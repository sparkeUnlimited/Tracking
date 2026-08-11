import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { Entries } from '../hooks/useEntries';
import {
  localDateKey,
  dateKeyOf,
  formatTime,
  symptomMeta,
  ageFromDob,
  formatHeight,
  formatWeight,
  SEVERITIES,
  SLEEP_QUALITY,
  MEAL_TYPES,
  type Profile,
} from '../lib/helpers';

const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'];

function lastNDays(n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(localDateKey(new Date(Date.now() - i * 86400000)));
  }
  return days;
}

function shortDay(dateKey: string): string {
  const d = new Date(dateKey + 'T12:00:00');
  return d.toLocaleDateString([], { month: 'numeric', day: 'numeric' });
}

const tooltipStyle = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  fontSize: 12,
  color: 'var(--text)',
};

const axisTick = { fill: 'var(--muted)', fontSize: 11 };

function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <div className="viz-legend">
      {items.map((i) => (
        <span key={i.label} className="lg-item">
          <span className="lg-swatch" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

export function Report({
  entries,
  profile,
  openSettings,
}: {
  entries: Entries;
  profile: Profile | null;
  openSettings: () => void;
}) {
  const [rangeDays, setRangeDays] = useState(14);
  const days = useMemo(() => lastNDays(rangeDays), [rangeDays]);
  const daySet = useMemo(() => new Set(days), [days]);

  const sleep = entries.sleep.filter((s) => daySet.has(s.date));
  const energy = entries.energy.filter((e) => daySet.has(dateKeyOf(e.timestamp)));
  const symptoms = entries.symptoms.filter((s) => daySet.has(dateKeyOf(s.timestamp)));
  const food = entries.food.filter((f) => daySet.has(dateKeyOf(f.timestamp)));

  // ---- daily energy average + before/after exercise ----
  const energyByDay = useMemo(
    () =>
      days.map((d) => {
        const dayEntries = energy.filter((e) => dateKeyOf(e.timestamp) === d);
        const avg = dayEntries.length
          ? dayEntries.reduce((s, e) => s + e.level, 0) / dayEntries.length
          : null;
        const before = dayEntries.filter((e) => e.context === 'before_exercise');
        const after = dayEntries.filter((e) => e.context === 'after_exercise');
        return {
          day: shortDay(d),
          avg: avg === null ? null : Math.round(avg * 10) / 10,
          before: before.length
            ? Math.round((before.reduce((s, e) => s + e.level, 0) / before.length) * 10) / 10
            : null,
          after: after.length
            ? Math.round((after.reduce((s, e) => s + e.level, 0) / after.length) * 10) / 10
            : null,
        };
      }),
    [days, energy],
  );

  // ---- exercise delta: pair each "after" with the nearest "before" ≤ 4h earlier ----
  const exerciseDelta = useMemo(() => {
    const befores = energy.filter((e) => e.context === 'before_exercise');
    const deltas: number[] = [];
    for (const after of energy.filter((e) => e.context === 'after_exercise')) {
      const at = new Date(after.timestamp).getTime();
      const match = befores
        .filter((b) => {
          const bt = new Date(b.timestamp).getTime();
          return bt < at && at - bt <= 4 * 3600000;
        })
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
      if (match) deltas.push(after.level - match.level);
    }
    if (!deltas.length) return null;
    return Math.round((deltas.reduce((s, d) => s + d, 0) / deltas.length) * 10) / 10;
  }, [energy]);

  const sleepByDay = useMemo(
    () =>
      days.map((d) => {
        const s = sleep.find((x) => x.date === d);
        return { day: shortDay(d), hours: s?.hours ?? null, quality: s?.quality ?? null };
      }),
    [days, sleep],
  );

  // ---- symptoms per day, stacked by type (top 3 types + Other) ----
  const symptomTypes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of symptoms) {
      const t = s.type ?? 'other';
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
    return sorted.length > 4 ? [...sorted.slice(0, 3), 'other_folded'] : sorted;
  }, [symptoms]);

  const symptomsByDay = useMemo(
    () =>
      days.map((d) => {
        const row: Record<string, number | string> = { day: shortDay(d) };
        for (const t of symptomTypes) row[t] = 0;
        for (const s of symptoms.filter((x) => dateKeyOf(x.timestamp) === d)) {
          const t = s.type ?? 'other';
          const key = symptomTypes.includes(t) ? t : 'other_folded';
          row[key] = ((row[key] as number) ?? 0) + 1;
        }
        return row;
      }),
    [days, symptoms, symptomTypes],
  );

  const avgSleep = sleep.length
    ? Math.round((sleep.reduce((s, x) => s + (x.hours ?? 0), 0) / sleep.length) * 10) / 10
    : null;
  const avgEnergy = energy.length
    ? Math.round((energy.reduce((s, x) => s + x.level, 0) / energy.length) * 10) / 10
    : null;

  function exportCsv() {
    const rows: string[][] = [['type', 'date', 'time', 'value', 'detail', 'notes']];
    for (const s of entries.sleep) {
      rows.push(['sleep', s.date, '', `${s.hours ?? ''}h, quality ${s.quality}/5`, `${s.bedTime ?? ''} -> ${s.wakeTime ?? ''}, woke ${s.wakeUps ?? 0}x`, s.notes ?? '']);
    }
    for (const e of entries.energy) {
      const d = new Date(e.timestamp);
      rows.push(['energy', localDateKey(d), d.toLocaleTimeString(), `${e.level}/5`, `${e.context ?? 'general'}${e.activity ? ` (${e.activity})` : ''}`, e.notes ?? '']);
    }
    for (const s of entries.symptoms) {
      const d = new Date(s.timestamp);
      rows.push(['symptom', localDateKey(d), d.toLocaleTimeString(), `${symptomMeta(s.type).label}, severity ${s.severity}/3`, s.location ?? '', s.notes ?? '']);
    }
    for (const f of entries.food) {
      const d = new Date(f.timestamp);
      rows.push(['food', localDateKey(d), d.toLocaleTimeString(), f.mealType ?? '', f.description, f.appetite ? `appetite ${f.appetite}/3` : '']);
    }
    const csv = rows
      .map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `recharge-export-${localDateKey()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const rangeLabel = `${new Date(days[0] + 'T12:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${new Date(days[days.length - 1] + 'T12:00:00').toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <div>
      <h1 className="page-title">Report</h1>
      <p className="subtle no-print" style={{ margin: '0 0 14px' }}>
        A summary to show the hematologist. Print it or export the raw data.
      </p>

      <div className="print-only" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>
          Health log
          {profile ? ` — ${profile.firstName}${profile.lastName ? ` ${profile.lastName}` : ''}` : ''}
        </h2>
        {profile && (
          <p style={{ margin: '4px 0 0', fontSize: 13 }}>
            {[
              ageFromDob(profile.dateOfBirth) !== null
                ? `Age ${ageFromDob(profile.dateOfBirth)} (DOB ${profile.dateOfBirth})`
                : '',
              profile.gender ?? '',
              formatHeight(profile.heightCm, profile.units ?? 'imperial'),
              formatWeight(profile.weightKg, profile.units ?? 'imperial'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        <p style={{ margin: '4px 0 0', fontSize: 13 }}>
          {rangeLabel} · Generated {new Date().toLocaleDateString()} · Tracked with Recharge
        </p>
      </div>

      <div className="range-row">
        {[7, 14, 30].map((n) => (
          <button
            key={n}
            className={`chip ${rangeDays === n ? 'selected' : ''}`}
            onClick={() => setRangeDays(n)}
          >
            Last {n} days
          </button>
        ))}
      </div>

      {!profile && (
        <div className="card no-print">
          <p className="card-title">👤 Add his details</p>
          <p className="subtle" style={{ margin: '0 0 10px' }}>
            Name, age, height and weight go at the top of the printed report.
          </p>
          <button className="action-btn" style={{ width: '100%' }} onClick={openSettings}>
            Open Settings
          </button>
        </div>
      )}

      <div className="stat-tiles">
        <div className="stat-tile">
          <div className="st-value">{avgSleep === null ? '—' : `${avgSleep}h`}</div>
          <div className="st-label">Average sleep ({sleep.length} nights logged)</div>
        </div>
        <div className="stat-tile">
          <div className="st-value">{avgEnergy === null ? '—' : `${avgEnergy}/5`}</div>
          <div className="st-label">Average energy ({energy.length} check-ins)</div>
        </div>
        <div className="stat-tile">
          <div className="st-value">{symptoms.length}</div>
          <div className="st-label">Symptoms logged</div>
        </div>
        <div className="stat-tile">
          <div className="st-value">{exerciseDelta === null ? '—' : exerciseDelta > 0 ? `+${exerciseDelta}` : exerciseDelta}</div>
          <div className="st-label">Avg energy change after exercise (same-day pairs)</div>
        </div>
      </div>

      <div className="viz-card">
        <p className="viz-title">Energy by day (1–5)</p>
        <Legend
          items={[
            { color: SERIES[0], label: 'Daily average' },
            { color: SERIES[1], label: 'Before exercise' },
            { color: SERIES[2], label: 'After exercise' },
          ]}
        />
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={energyByDay} margin={{ top: 6, right: 12, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="var(--viz-grid)" vertical={false} />
            <XAxis dataKey="day" tick={axisTick} stroke="var(--viz-axis)" minTickGap={20} tickLine={false} />
            <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={axisTick} stroke="var(--viz-axis)" tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line
              type="monotone"
              dataKey="avg"
              name="Daily average"
              stroke={SERIES[0]}
              strokeWidth={2}
              dot={{ r: 3, fill: SERIES[0], strokeWidth: 0 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="before"
              name="Before exercise"
              stroke={SERIES[1]}
              strokeWidth={0}
              dot={{ r: 5, fill: SERIES[1], stroke: 'var(--viz-surface)', strokeWidth: 2 }}
              legendType="circle"
            />
            <Line
              type="monotone"
              dataKey="after"
              name="After exercise"
              stroke={SERIES[2]}
              strokeWidth={0}
              dot={{ r: 5, fill: SERIES[2], stroke: 'var(--viz-surface)', strokeWidth: 2 }}
              legendType="circle"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="viz-card">
        <p className="viz-title">Sleep hours by night</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={sleepByDay} margin={{ top: 6, right: 12, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="var(--viz-grid)" vertical={false} />
            <XAxis dataKey="day" tick={axisTick} stroke="var(--viz-axis)" minTickGap={20} tickLine={false} />
            <YAxis domain={[0, 12]} tick={axisTick} stroke="var(--viz-axis)" tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--accent-soft)' }} />
            <Bar dataKey="hours" name="Hours slept" fill={SERIES[0]} maxBarSize={14} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {symptoms.length > 0 && (
        <div className="viz-card">
          <p className="viz-title">Symptoms per day</p>
          <Legend
            items={symptomTypes.map((t, i) => ({
              color: SERIES[i % SERIES.length],
              label: t === 'other_folded' ? 'Other' : symptomMeta(t as never).label,
            }))}
          />
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={symptomsByDay} margin={{ top: 6, right: 12, left: -22, bottom: 0 }}>
              <CartesianGrid stroke="var(--viz-grid)" vertical={false} />
              <XAxis dataKey="day" tick={axisTick} stroke="var(--viz-axis)" minTickGap={20} tickLine={false} />
              <YAxis allowDecimals={false} tick={axisTick} stroke="var(--viz-axis)" tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--accent-soft)' }} />
              {symptomTypes.map((t, i) => (
                <Bar
                  key={t}
                  dataKey={t}
                  name={t === 'other_folded' ? 'Other' : symptomMeta(t as never).label}
                  stackId="s"
                  fill={SERIES[i % SERIES.length]}
                  maxBarSize={14}
                  stroke="var(--viz-surface)"
                  strokeWidth={1}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="report-actions">
        <button className="action-btn primary" onClick={() => window.print()}>
          🖨️ Print / PDF
        </button>
        <button className="action-btn" onClick={exportCsv}>
          ⬇️ Export CSV
        </button>
      </div>

      {/* Detail tables — always in print, collapsible summary on screen */}
      <details className="card no-print">
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>
          📄 Raw entries in this range (what the doctor's printout includes)
        </summary>
        <DetailTables sleep={sleep} energy={energy} symptoms={symptoms} food={food} />
      </details>
      <div className="print-only">
        <DetailTables sleep={sleep} energy={energy} symptoms={symptoms} food={food} />
      </div>
    </div>
  );
}

function DetailTables({
  sleep,
  energy,
  symptoms,
  food,
}: {
  sleep: Entries['sleep'];
  energy: Entries['energy'];
  symptoms: Entries['symptoms'];
  food: Entries['food'];
}) {
  return (
    <div style={{ marginTop: 12 }}>
      {symptoms.length > 0 && (
        <>
          <h3 style={{ fontSize: 14 }}>Symptom log</h3>
          <table className="report-table">
            <thead>
              <tr><th>Date</th><th>Time</th><th>Symptom</th><th>Severity</th><th>Where / notes</th></tr>
            </thead>
            <tbody>
              {symptoms.map((s) => (
                <tr key={s.id}>
                  <td>{dateKeyOf(s.timestamp)}</td>
                  <td>{formatTime(s.timestamp)}</td>
                  <td>{symptomMeta(s.type).label}</td>
                  <td>{SEVERITIES.find((x) => x.level === s.severity)?.label}</td>
                  <td>{[s.location, s.notes].filter(Boolean).join(' — ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {sleep.length > 0 && (
        <>
          <h3 style={{ fontSize: 14 }}>Sleep log</h3>
          <table className="report-table">
            <thead>
              <tr><th>Night of</th><th>Bed → wake</th><th>Hours</th><th>Quality</th><th>Wake-ups</th></tr>
            </thead>
            <tbody>
              {sleep.map((s) => (
                <tr key={s.id}>
                  <td>{s.date}</td>
                  <td>{s.bedTime} → {s.wakeTime}</td>
                  <td>{s.hours}h</td>
                  <td>{SLEEP_QUALITY.find((q) => q.level === s.quality)?.label} ({s.quality}/5)</td>
                  <td>{s.wakeUps ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {energy.length > 0 && (
        <>
          <h3 style={{ fontSize: 14 }}>Energy log</h3>
          <table className="report-table">
            <thead>
              <tr><th>Date</th><th>Time</th><th>Level</th><th>Context</th></tr>
            </thead>
            <tbody>
              {energy.map((e) => (
                <tr key={e.id}>
                  <td>{dateKeyOf(e.timestamp)}</td>
                  <td>{formatTime(e.timestamp)}</td>
                  <td>{e.level}/5</td>
                  <td>
                    {e.context === 'before_exercise' ? 'Before exercise' : e.context === 'after_exercise' ? 'After exercise' : 'Check-in'}
                    {e.activity ? ` — ${e.activity}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {food.length > 0 && (
        <>
          <h3 style={{ fontSize: 14 }}>Food log</h3>
          <table className="report-table">
            <thead>
              <tr><th>Date</th><th>Time</th><th>Meal</th><th>What</th><th>Appetite</th></tr>
            </thead>
            <tbody>
              {food.map((f) => (
                <tr key={f.id}>
                  <td>{dateKeyOf(f.timestamp)}</td>
                  <td>{formatTime(f.timestamp)}</td>
                  <td>{MEAL_TYPES.find((m) => m.type === f.mealType)?.label}</td>
                  <td>{f.description}</td>
                  <td>{f.appetite ? `${f.appetite}/3` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
