import { useEffect, useMemo, useState } from 'react';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import type { SleepEntry, EnergyEntry, SymptomEntry, FoodEntry } from '../lib/helpers';
import { dateKeyOf, streakDays } from '../lib/helpers';

const client = generateClient<Schema>();

export { client };

export interface Entries {
  sleep: SleepEntry[];
  energy: EnergyEntry[];
  symptoms: SymptomEntry[];
  food: FoodEntry[];
  loading: boolean;
  streak: number;
}

/** Live-syncing view of all four models (observeQuery keeps every device in sync). */
export function useEntries(): Entries {
  const [sleep, setSleep] = useState<SleepEntry[]>([]);
  const [energy, setEnergy] = useState<EnergyEntry[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomEntry[]>([]);
  const [food, setFood] = useState<FoodEntry[]>([]);
  const [loaded, setLoaded] = useState(0);

  useEffect(() => {
    const subs = [
      client.models.SleepEntry.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          setSleep([...items].sort((a, b) => b.date.localeCompare(a.date)));
          if (isSynced) setLoaded((n) => n | 1);
        },
      }),
      client.models.EnergyEntry.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          setEnergy([...items].sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
          if (isSynced) setLoaded((n) => n | 2);
        },
      }),
      client.models.SymptomEntry.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          setSymptoms([...items].sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
          if (isSynced) setLoaded((n) => n | 4);
        },
      }),
      client.models.FoodEntry.observeQuery().subscribe({
        next: ({ items, isSynced }) => {
          setFood([...items].sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
          if (isSynced) setLoaded((n) => n | 8);
        },
      }),
    ];
    return () => subs.forEach((s) => s.unsubscribe());
  }, []);

  const streak = useMemo(() => {
    const dates = new Set<string>();
    sleep.forEach((e) => dates.add(e.date));
    energy.forEach((e) => dates.add(dateKeyOf(e.timestamp)));
    symptoms.forEach((e) => dates.add(dateKeyOf(e.timestamp)));
    food.forEach((e) => dates.add(dateKeyOf(e.timestamp)));
    return streakDays(dates);
  }, [sleep, energy, symptoms, food]);

  return { sleep, energy, symptoms, food, loading: loaded !== 15, streak };
}
