import type { Entries } from '../hooks/useEntries';
import {
  localDateKey,
  dateKeyOf,
  formatTime,
  energyMeta,
  symptomMeta,
  SEVERITIES,
} from '../lib/helpers';

function last7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) days.push(localDateKey(new Date(Date.now() - i * 86400000)));
  return days;
}

/** Which days this week have at least one entry per daily-expected category.
 *  Symptoms are deliberately excluded: no symptom logged is a good day, not a gap. */
function WeekCoverage({ entries }: { entries: Entries }) {
  const days = last7Days();
  const rows = [
    { emoji: '😴', label: 'Sleep', has: (d: string) => entries.sleep.some((s) => s.date === d) },
    {
      emoji: '🔋',
      label: 'Energy',
      has: (d: string) => entries.energy.some((e) => dateKeyOf(e.timestamp) === d),
    },
    {
      emoji: '🍽️',
      label: 'Food',
      has: (d: string) => entries.food.some((f) => dateKeyOf(f.timestamp) === d),
    },
  ];

  return (
    <div className="card">
      <p className="card-title">📅 Last 7 days</p>
      <div className="week-grid">
        <div className="week-row week-head">
          <span className="week-label" />
          {days.map((d) => (
            <span key={d} className="week-cell subtle">
              {new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: 'narrow' })}
            </span>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.label} className="week-row">
            <span className="week-label" title={row.label}>
              {row.emoji}
            </span>
            {days.map((d) => (
              <span key={d} className={`week-cell ${row.has(d) ? 'done' : 'missed'}`}>
                {row.has(d) ? '✓' : '·'}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export type SheetKind =
  | { kind: 'energy'; context?: 'before_exercise' | 'after_exercise' }
  | { kind: 'sleep' }
  | { kind: 'symptom' }
  | { kind: 'food' }
  | { kind: 'settings' };

export function Home({
  entries,
  openSheet,
}: {
  entries: Entries;
  openSheet: (s: SheetKind) => void;
}) {
  const today = localDateKey();
  const sleepToday = entries.sleep.find((s) => s.date === today);
  const energyToday = entries.energy.filter((e) => dateKeyOf(e.timestamp) === today);
  const symptomsToday = entries.symptoms.filter((e) => dateKeyOf(e.timestamp) === today);
  const foodToday = entries.food.filter((e) => dateKeyOf(e.timestamp) === today);
  const lastEnergy = energyToday[0];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Morning' : hour < 18 ? 'Hey' : 'Evening';

  return (
    <div>
      <div className="row spread">
        <h1 className="page-title">{greeting} 👋</h1>
        <div className="row">
          {entries.streak > 0 && (
            <span className="streak-pill">🔥 {entries.streak} day{entries.streak === 1 ? '' : 's'}</span>
          )}
          <button
            className="settings-btn"
            aria-label="Settings"
            onClick={() => openSheet({ kind: 'settings' })}
          >
            ⚙️
          </button>
        </div>
      </div>
      <p className="subtle" style={{ margin: '0 0 16px' }}>
        {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>

      <div className="quick-grid">
        <button className="quick-btn" onClick={() => openSheet({ kind: 'energy' })}>
          <span className="q-emoji">🔋</span>
          <span className="q-label">Energy check</span>
          <span className="q-sub">
            {lastEnergy
              ? `Last: ${energyMeta(lastEnergy.level).emoji} at ${formatTime(lastEnergy.timestamp)}`
              : 'Not logged yet today'}
          </span>
        </button>
        <button className="quick-btn" onClick={() => openSheet({ kind: 'sleep' })}>
          <span className="q-emoji">😴</span>
          <span className="q-label">Sleep</span>
          <span className="q-sub">
            {sleepToday ? `${sleepToday.hours}h last night ✓` : 'How was last night?'}
          </span>
        </button>
        <button className="quick-btn" onClick={() => openSheet({ kind: 'symptom' })}>
          <span className="q-emoji">🩹</span>
          <span className="q-label">Body stuff</span>
          <span className="q-sub">Bruise, nosebleed, pain…</span>
        </button>
        <button className="quick-btn" onClick={() => openSheet({ kind: 'food' })}>
          <span className="q-emoji">🍽️</span>
          <span className="q-label">Food</span>
          <span className="q-sub">
            {foodToday.length
              ? `${foodToday.length} meal${foodToday.length === 1 ? '' : 's'} logged`
              : 'What did you eat?'}
          </span>
        </button>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <p className="card-title">🏃 Exercising?</p>
        <div className="row">
          <button
            className="chip"
            style={{ flex: 1 }}
            onClick={() => openSheet({ kind: 'energy', context: 'before_exercise' })}
          >
            Log energy before
          </button>
          <button
            className="chip"
            style={{ flex: 1 }}
            onClick={() => openSheet({ kind: 'energy', context: 'after_exercise' })}
          >
            Log energy after
          </button>
        </div>
        <p className="subtle" style={{ margin: '10px 0 0' }}>
          Doing both shows the doctor exactly how exercise hits your energy.
        </p>
      </div>

      <WeekCoverage entries={entries} />

      {(energyToday.length > 0 || symptomsToday.length > 0) && (
        <div className="card">
          <p className="card-title">📋 Today so far</p>
          {energyToday
            .slice()
            .reverse()
            .map((e) => (
              <div key={e.id} className="row spread" style={{ padding: '4px 0', fontSize: 14 }}>
                <span>
                  {energyMeta(e.level).emoji} Energy: {energyMeta(e.level).label}
                  {e.context === 'before_exercise' && ' (before exercise)'}
                  {e.context === 'after_exercise' && ' (after exercise)'}
                </span>
                <span className="subtle">{formatTime(e.timestamp)}</span>
              </div>
            ))}
          {symptomsToday
            .slice()
            .reverse()
            .map((s) => (
              <div key={s.id} className="row spread" style={{ padding: '4px 0', fontSize: 14 }}>
                <span>
                  {symptomMeta(s.type).emoji} {symptomMeta(s.type).label} (
                  {SEVERITIES.find((x) => x.level === s.severity)?.label.toLowerCase()})
                </span>
                <span className="subtle">{formatTime(s.timestamp)}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
