import { useEffect, useState } from 'react';
import { client } from './useEntries';
import type { Profile } from '../lib/helpers';

export interface ProfileFields {
  firstName: string;
  lastName?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  units?: string | null;
}

/** The family shares a single Profile record (first one wins); create-or-update. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const sub = client.models.Profile.observeQuery().subscribe({
      next: ({ items }) => {
        const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        setProfile(sorted[0] ?? null);
      },
    });
    return () => sub.unsubscribe();
  }, []);

  async function save(fields: ProfileFields) {
    const { errors } = profile
      ? await client.models.Profile.update({ id: profile.id, ...fields })
      : await client.models.Profile.create(fields);
    if (errors?.length) throw new Error(errors[0].message);
  }

  return { profile, save };
}
