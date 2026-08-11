import type { Schema } from '../../amplify/data/resource';

export type SleepEntry = Schema['SleepEntry']['type'];
export type EnergyEntry = Schema['EnergyEntry']['type'];
export type SymptomEntry = Schema['SymptomEntry']['type'];
export type FoodEntry = Schema['FoodEntry']['type'];

export type EnergyContext = NonNullable<EnergyEntry['context']>;
export type SymptomType = NonNullable<SymptomEntry['type']>;
export type MealType = NonNullable<FoodEntry['mealType']>;

export const ENERGY_LEVELS: { level: number; emoji: string; label: string }[] = [
  { level: 1, emoji: '🪫', label: 'Empty' },
  { level: 2, emoji: '😮‍💨', label: 'Low' },
  { level: 3, emoji: '🙂', label: 'OK' },
  { level: 4, emoji: '😄', label: 'Good' },
  { level: 5, emoji: '⚡', label: 'Full' },
];

export const SLEEP_QUALITY: { level: number; emoji: string; label: string }[] = [
  { level: 1, emoji: '😫', label: 'Awful' },
  { level: 2, emoji: '😕', label: 'Rough' },
  { level: 3, emoji: '😐', label: 'OK' },
  { level: 4, emoji: '😊', label: 'Good' },
  { level: 5, emoji: '😴', label: 'Great' },
];

export const SYMPTOM_TYPES: { type: SymptomType; emoji: string; label: string }[] = [
  { type: 'bruise', emoji: '🟣', label: 'Bruise' },
  { type: 'nosebleed', emoji: '🩸', label: 'Nosebleed' },
  { type: 'bone_pain', emoji: '🦴', label: 'Bone pain' },
  { type: 'joint_pain', emoji: '🦵', label: 'Joint pain' },
  { type: 'headache', emoji: '🤕', label: 'Headache' },
  { type: 'fever', emoji: '🤒', label: 'Fever / hot' },
  { type: 'pale', emoji: '😶', label: 'Looking pale' },
  { type: 'other', emoji: '❓', label: 'Other' },
];

export const SEVERITIES: { level: number; label: string }[] = [
  { level: 1, label: 'Mild' },
  { level: 2, label: 'Medium' },
  { level: 3, label: 'Bad' },
];

export const MEAL_TYPES: { type: MealType; emoji: string; label: string }[] = [
  { type: 'breakfast', emoji: '🥞', label: 'Breakfast' },
  { type: 'lunch', emoji: '🥪', label: 'Lunch' },
  { type: 'dinner', emoji: '🍝', label: 'Dinner' },
  { type: 'snack', emoji: '🍎', label: 'Snack' },
];

export const APPETITES: { level: number; emoji: string; label: string }[] = [
  { level: 1, emoji: '😒', label: 'Not hungry' },
  { level: 2, emoji: '🙂', label: 'Normal' },
  { level: 3, emoji: '😋', label: 'Starving' },
];

export const ACTIVITY_SUGGESTIONS = ['Gym class', 'Basketball', 'Biking', 'Walking', 'Running', 'Swimming'];

export function symptomMeta(type: SymptomType | null | undefined) {
  return SYMPTOM_TYPES.find((s) => s.type === type) ?? SYMPTOM_TYPES[SYMPTOM_TYPES.length - 1];
}

export function energyMeta(level: number) {
  return ENERGY_LEVELS.find((e) => e.level === level) ?? ENERGY_LEVELS[2];
}

/** "2026-08-11" in local time */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateKeyOf(iso: string): string {
  return localDateKey(new Date(iso));
}

/** Hours slept from "22:30" to "07:15", handling midnight crossover. */
export function sleepHours(bedTime: string, wakeTime: string): number {
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let minutes = wh * 60 + wm - (bh * 60 + bm);
  if (minutes <= 0) minutes += 24 * 60;
  return Math.round((minutes / 60) * 10) / 10;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatDay(dateKey: string): string {
  const today = localDateKey();
  const yest = localDateKey(new Date(Date.now() - 86400000));
  if (dateKey === today) return 'Today';
  if (dateKey === yest) return 'Yesterday';
  const d = new Date(dateKey + 'T12:00:00');
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Consecutive days (ending today or yesterday) with at least one entry. */
export function streakDays(allDates: Set<string>): number {
  let streak = 0;
  const cursor = new Date();
  if (!allDates.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (allDates.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
