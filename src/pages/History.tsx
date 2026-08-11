import { useMemo } from 'react';
import type { Entries } from '../hooks/useEntries';
import { client } from '../hooks/useEntries';
import {
  dateKeyOf,
  formatDay,
  formatTime,
  energyMeta,
  symptomMeta,
  SLEEP_QUALITY,
  SEVERITIES,
  MEAL_TYPES,
} from '../lib/helpers';

interface HistoryItem {
  id: string;
  model: 'SleepEntry' | 'EnergyEntry' | 'SymptomEntry' | 'FoodEntry';
  dateKey: string;
  sortKey: string;
  emoji: string;
  title: string;
  sub: string;
  time: string;
}

export function History({ entries, onError }: { entries: Entries; onError: (m: string) => void }) {
  const items = useMemo<HistoryItem[]>(() => {
    const list: HistoryItem[] = [];
    for (const s of entries.sleep) {
      list.push({
        id: s.id,
        model: 'SleepEntry',
        dateKey: s.date,
        sortKey: `${s.date}T05:00:00`,
        emoji: '😴',
        title: `Slept ${s.hours ?? '?'}h — ${SLEEP_QUALITY.find((q) => q.level === s.quality)?.label ?? ''}`,
        sub: [s.bedTime && s.wakeTime ? `${s.bedTime} → ${s.wakeTime}` : '', s.wakeUps ? `woke ${s.wakeUps}×` : '']
          .filter(Boolean)
          .join(' · '),
        time: '',
      });
    }
    for (const e of entries.energy) {
      const m = energyMeta(e.level);
      const ctx =
        e.context === 'before_exercise'
          ? 'Before exercise'
          : e.context === 'after_exercise'
            ? 'After exercise'
            : 'Check-in';
      list.push({
        id: e.id,
        model: 'EnergyEntry',
        dateKey: dateKeyOf(e.timestamp),
        sortKey: e.timestamp,
        emoji: m.emoji,
        title: `Energy: ${m.label} (${e.level}/5)`,
        sub: [ctx, e.activity].filter(Boolean).join(' · '),
        time: formatTime(e.timestamp),
      });
    }
    for (const s of entries.symptoms) {
      const m = symptomMeta(s.type);
      list.push({
        id: s.id,
        model: 'SymptomEntry',
        dateKey: dateKeyOf(s.timestamp),
        sortKey: s.timestamp,
        emoji: m.emoji,
        title: `${m.label} — ${SEVERITIES.find((x) => x.level === s.severity)?.label ?? ''}`,
        sub: [s.location, s.notes].filter(Boolean).join(' · '),
        time: formatTime(s.timestamp),
      });
    }
    for (const f of entries.food) {
      const m = MEAL_TYPES.find((x) => x.type === f.mealType);
      list.push({
        id: f.id,
        model: 'FoodEntry',
        dateKey: dateKeyOf(f.timestamp),
        sortKey: f.timestamp,
        emoji: m?.emoji ?? '🍽️',
        title: `${m?.label ?? 'Meal'}: ${f.description}`,
        sub: '',
        time: formatTime(f.timestamp),
      });
    }
    return list.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [entries]);

  const groups = useMemo(() => {
    const map = new Map<string, HistoryItem[]>();
    for (const item of items) {
      const g = map.get(item.dateKey) ?? [];
      g.push(item);
      map.set(item.dateKey, g);
    }
    return [...map.entries()];
  }, [items]);

  async function remove(item: HistoryItem) {
    if (!confirm(`Delete this entry?\n\n${item.emoji} ${item.title}`)) return;
    try {
      const del = { id: item.id };
      const { errors } =
        item.model === 'SleepEntry'
          ? await client.models.SleepEntry.delete(del)
          : item.model === 'EnergyEntry'
            ? await client.models.EnergyEntry.delete(del)
            : item.model === 'SymptomEntry'
              ? await client.models.SymptomEntry.delete(del)
              : await client.models.FoodEntry.delete(del);
      if (errors?.length) throw new Error(errors[0].message);
    } catch (e) {
      console.error(e);
      onError("Couldn't delete — try again");
    }
  }

  if (items.length === 0) {
    return (
      <div>
        <h1 className="page-title">History</h1>
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <div style={{ fontSize: 40 }}>📭</div>
          <p className="subtle">Nothing logged yet. Head to Home and tap a button!</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">History</h1>
      <p className="subtle" style={{ margin: '0 0 16px' }}>
        {items.length} entries — tap 🗑 to remove a mistake
      </p>
      {groups.map(([dateKey, group]) => (
        <div key={dateKey} className="day-group">
          <p className="day-head">{formatDay(dateKey)}</p>
          {group.map((item) => (
            <div key={item.id} className="entry-row">
              <span className="e-emoji">{item.emoji}</span>
              <div className="e-main">
                <div className="e-title">{item.title}</div>
                {item.sub && <div className="e-sub">{item.sub}</div>}
              </div>
              {item.time && <span className="e-time">{item.time}</span>}
              <button className="entry-del" onClick={() => remove(item)} aria-label="Delete entry">
                🗑
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
