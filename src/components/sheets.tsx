import { useState } from 'react';
import { client } from '../hooks/useEntries';
import { Sheet, ScaleRow, ChipRow, Field } from './ui';
import {
  ENERGY_LEVELS,
  SLEEP_QUALITY,
  SYMPTOM_TYPES,
  SEVERITIES,
  MEAL_TYPES,
  APPETITES,
  ACTIVITY_SUGGESTIONS,
  sleepHours,
  localDateKey,
  type EnergyContext,
  type SymptomType,
  type MealType,
} from '../lib/helpers';

interface SheetProps {
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}

async function trySave(
  fn: () => Promise<{ errors?: { message: string }[] | null }>,
  onSaved: () => void,
  onError: (msg: string) => void,
  setBusy: (b: boolean) => void,
) {
  setBusy(true);
  try {
    const { errors } = await fn();
    if (errors?.length) throw new Error(errors[0].message);
    onSaved();
  } catch (e) {
    console.error(e);
    onError("Couldn't save — check your internet and try again");
    setBusy(false);
  }
}

export function EnergySheet({
  initialContext,
  onClose,
  onSaved,
  onError,
}: SheetProps & { initialContext?: EnergyContext }) {
  const [level, setLevel] = useState<number | null>(null);
  const [context, setContext] = useState<EnergyContext>(initialContext ?? 'general');
  const [activity, setActivity] = useState('');
  const [busy, setBusy] = useState(false);
  const isExercise = context !== 'general';

  return (
    <Sheet title="How's your battery?" emoji="🔋" onClose={onClose}>
      <Field label="Right now I feel…">
        <ScaleRow options={ENERGY_LEVELS} value={level} onChange={setLevel} />
      </Field>
      <Field label="When is this?">
        <ChipRow
          options={[
            { value: 'general' as EnergyContext, label: 'Just checking in' },
            { value: 'before_exercise' as EnergyContext, label: 'Before exercise' },
            { value: 'after_exercise' as EnergyContext, label: 'After exercise' },
          ]}
          value={context}
          onChange={setContext}
        />
      </Field>
      {isExercise && (
        <Field label="What activity? (optional)">
          <div className="chip-row" style={{ marginBottom: 8 }}>
            {ACTIVITY_SUGGESTIONS.map((a) => (
              <button
                key={a}
                className={`chip ${activity === a ? 'selected' : ''}`}
                onClick={() => setActivity(activity === a ? '' : a)}
              >
                {a}
              </button>
            ))}
          </div>
          <input
            className="text-input"
            placeholder="Or type it…"
            value={ACTIVITY_SUGGESTIONS.includes(activity) ? '' : activity}
            onChange={(e) => setActivity(e.target.value)}
          />
        </Field>
      )}
      <button
        className="save-btn"
        disabled={level === null || busy}
        onClick={() =>
          trySave(
            () =>
              client.models.EnergyEntry.create({
                timestamp: new Date().toISOString(),
                level: level!,
                context,
                activity: activity || undefined,
              }),
            () => onSaved('Energy logged ⚡'),
            onError,
            setBusy,
          )
        }
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </Sheet>
  );
}

export function SleepSheet({ onClose, onSaved, onError }: SheetProps) {
  const [bedTime, setBedTime] = useState('22:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState<number | null>(null);
  const [wakeUps, setWakeUps] = useState(0);
  const [busy, setBusy] = useState(false);
  const hours = sleepHours(bedTime, wakeTime);

  return (
    <Sheet title="Last night's sleep" emoji="😴" onClose={onClose}>
      <Field label="Lights out → woke up">
        <div className="row">
          <input
            type="time"
            className="time-input"
            value={bedTime}
            onChange={(e) => setBedTime(e.target.value)}
          />
          <span>→</span>
          <input
            type="time"
            className="time-input"
            value={wakeTime}
            onChange={(e) => setWakeTime(e.target.value)}
          />
          <span className="subtle" style={{ marginLeft: 'auto', fontWeight: 700 }}>
            {hours}h
          </span>
        </div>
      </Field>
      <Field label="How was it?">
        <ScaleRow options={SLEEP_QUALITY} value={quality} onChange={setQuality} />
      </Field>
      <Field label="Times you woke up in the night">
        <div className="row">
          {[0, 1, 2, 3, 4].map((n) => (
            <button
              key={n}
              className={`chip ${wakeUps === n ? 'selected' : ''}`}
              onClick={() => setWakeUps(n)}
            >
              {n === 4 ? '4+' : n}
            </button>
          ))}
        </div>
      </Field>
      <button
        className="save-btn"
        disabled={quality === null || busy}
        onClick={() =>
          trySave(
            () =>
              client.models.SleepEntry.create({
                date: localDateKey(),
                bedTime,
                wakeTime,
                hours,
                quality: quality!,
                wakeUps,
              }),
            () => onSaved('Sleep logged 😴'),
            onError,
            setBusy,
          )
        }
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </Sheet>
  );
}

export function SymptomSheet({ onClose, onSaved, onError }: SheetProps) {
  const [type, setType] = useState<SymptomType | null>(null);
  const [severity, setSeverity] = useState<number | null>(null);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const needsLocation = type === 'bruise' || type === 'bone_pain' || type === 'joint_pain';

  return (
    <Sheet title="What's going on?" emoji="🩹" onClose={onClose}>
      <Field label="Pick one">
        <div className="symptom-grid">
          {SYMPTOM_TYPES.map((s) => (
            <button
              key={s.type}
              className={`scale-btn ${type === s.type ? 'selected' : ''}`}
              onClick={() => setType(s.type)}
            >
              <span className="emoji">{s.emoji}</span>
              <span className="lbl">{s.label}</span>
            </button>
          ))}
        </div>
      </Field>
      <Field label="How bad?">
        <ScaleRow options={SEVERITIES} value={severity} onChange={setSeverity} />
      </Field>
      {needsLocation && (
        <Field label="Where on your body? (optional)">
          <input
            className="text-input"
            placeholder="e.g. left shin, right knee…"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </Field>
      )}
      <Field label="Anything else? (optional)">
        <input
          className="text-input"
          placeholder="e.g. happened during gym class"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      <button
        className="save-btn"
        disabled={type === null || severity === null || busy}
        onClick={() =>
          trySave(
            () =>
              client.models.SymptomEntry.create({
                timestamp: new Date().toISOString(),
                type: type!,
                severity: severity!,
                location: location || undefined,
                notes: notes || undefined,
              }),
            () => onSaved('Logged — nice catch 🩹'),
            onError,
            setBusy,
          )
        }
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </Sheet>
  );
}

export function FoodSheet({ onClose, onSaved, onError }: SheetProps) {
  const now = new Date().getHours();
  const guess: MealType = now < 10 ? 'breakfast' : now < 14 ? 'lunch' : now < 17 ? 'snack' : 'dinner';
  const [mealType, setMealType] = useState<MealType>(guess);
  const [description, setDescription] = useState('');
  const [appetite, setAppetite] = useState<number | null>(2);
  const [busy, setBusy] = useState(false);

  return (
    <Sheet title="What did you eat?" emoji="🍽️" onClose={onClose}>
      <Field label="Meal">
        <ChipRow
          options={MEAL_TYPES.map((m) => ({ value: m.type, label: `${m.emoji} ${m.label}` }))}
          value={mealType}
          onChange={setMealType}
        />
      </Field>
      <Field label="What was it?">
        <input
          className="text-input"
          placeholder="e.g. pizza + salad, glass of milk"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field label="How hungry were you?">
        <ScaleRow options={APPETITES} value={appetite} onChange={setAppetite} />
      </Field>
      <button
        className="save-btn"
        disabled={!description.trim() || busy}
        onClick={() =>
          trySave(
            () =>
              client.models.FoodEntry.create({
                timestamp: new Date().toISOString(),
                mealType,
                description: description.trim(),
                appetite: appetite ?? undefined,
              }),
            () => onSaved('Meal logged 🍽️'),
            onError,
            setBusy,
          )
        }
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </Sheet>
  );
}
