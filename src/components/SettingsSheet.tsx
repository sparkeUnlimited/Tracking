import { useState } from 'react';
import { Sheet, ChipRow, Field } from './ui';
import type { Profile } from '../lib/helpers';
import {
  GENDER_OPTIONS,
  ageFromDob,
  cmToFtIn,
  ftInToCm,
  kgToLb,
  lbToKg,
} from '../lib/helpers';
import type { ProfileFields } from '../hooks/useProfile';

export function SettingsSheet({
  profile,
  save,
  signOut,
  onClose,
  onSaved,
  onError,
}: {
  profile: Profile | null;
  save: (f: ProfileFields) => Promise<void>;
  signOut?: () => void;
  onClose: () => void;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [dob, setDob] = useState(profile?.dateOfBirth ?? '');
  const knownGender = GENDER_OPTIONS.includes(profile?.gender ?? '');
  const [gender, setGender] = useState(
    profile?.gender ? (knownGender ? profile.gender : 'Other') : '',
  );
  const [genderOther, setGenderOther] = useState(knownGender ? '' : (profile?.gender ?? ''));
  const [units, setUnits] = useState(profile?.units ?? 'imperial');
  const initFtIn = profile?.heightCm ? cmToFtIn(profile.heightCm) : { ft: '', inches: '' };
  const [ft, setFt] = useState(String(initFtIn.ft ?? ''));
  const [inches, setInches] = useState(String(initFtIn.inches ?? ''));
  const [cm, setCm] = useState(profile?.heightCm ? String(profile.heightCm) : '');
  const [weight, setWeight] = useState(
    profile?.weightKg ? String(units === 'metric' ? profile.weightKg : kgToLb(profile.weightKg)) : '',
  );
  const [busy, setBusy] = useState(false);

  const age = ageFromDob(dob);

  function switchUnits(next: string) {
    if (next === units) return;
    // convert whatever is typed so nothing is lost on toggle
    if (next === 'metric') {
      if (ft || inches) setCm(String(ftInToCm(Number(ft) || 0, Number(inches) || 0)));
      if (weight) setWeight(String(lbToKg(Number(weight) || 0)));
    } else {
      if (cm) {
        const f = cmToFtIn(Number(cm) || 0);
        setFt(String(f.ft));
        setInches(String(f.inches));
      }
      if (weight) setWeight(String(kgToLb(Number(weight) || 0)));
    }
    setUnits(next);
  }

  async function handleSave() {
    setBusy(true);
    try {
      const heightCm =
        units === 'metric'
          ? cm
            ? Number(cm)
            : null
          : ft || inches
            ? ftInToCm(Number(ft) || 0, Number(inches) || 0)
            : null;
      const weightKg = weight ? (units === 'metric' ? Number(weight) : lbToKg(Number(weight))) : null;
      await save({
        firstName: firstName.trim(),
        lastName: lastName.trim() || null,
        dateOfBirth: dob || null,
        gender: gender === 'Other' ? genderOther.trim() || 'Other' : gender || null,
        heightCm,
        weightKg,
        units,
      });
      onSaved('Saved ✓');
    } catch (e) {
      console.error(e);
      onError("Couldn't save — check your internet and try again");
      setBusy(false);
    }
  }

  return (
    <Sheet title="Settings" emoji="⚙️" onClose={onClose}>
      <Field label="First name">
        <input
          className="text-input"
          placeholder="First name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
      </Field>
      <Field label="Last name">
        <input
          className="text-input"
          placeholder="Last name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
      </Field>
      <Field label={age !== null ? `Birthday (age ${age})` : 'Birthday'}>
        <input
          type="date"
          className="text-input"
          value={dob}
          onChange={(e) => setDob(e.target.value)}
        />
      </Field>
      <Field label="Gender">
        <ChipRow
          options={GENDER_OPTIONS.map((g) => ({ value: g, label: g }))}
          value={gender || null}
          onChange={setGender}
        />
        {gender === 'Other' && (
          <input
            className="text-input"
            style={{ marginTop: 8 }}
            placeholder="How do you describe it? (optional)"
            value={genderOther}
            onChange={(e) => setGenderOther(e.target.value)}
          />
        )}
      </Field>
      <Field label="Units">
        <ChipRow
          options={[
            { value: 'imperial', label: 'ft / lb' },
            { value: 'metric', label: 'cm / kg' },
          ]}
          value={units}
          onChange={switchUnits}
        />
      </Field>
      <Field label="Height">
        {units === 'imperial' ? (
          <div className="row">
            <input
              type="number"
              className="text-input"
              style={{ width: 90 }}
              placeholder="ft"
              value={ft}
              onChange={(e) => setFt(e.target.value)}
            />
            <span className="subtle">ft</span>
            <input
              type="number"
              className="text-input"
              style={{ width: 90 }}
              placeholder="in"
              value={inches}
              onChange={(e) => setInches(e.target.value)}
            />
            <span className="subtle">in</span>
          </div>
        ) : (
          <div className="row">
            <input
              type="number"
              className="text-input"
              style={{ width: 120 }}
              placeholder="cm"
              value={cm}
              onChange={(e) => setCm(e.target.value)}
            />
            <span className="subtle">cm</span>
          </div>
        )}
      </Field>
      <Field label="Weight">
        <div className="row">
          <input
            type="number"
            className="text-input"
            style={{ width: 120 }}
            placeholder={units === 'metric' ? 'kg' : 'lb'}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <span className="subtle">{units === 'metric' ? 'kg' : 'lb'}</span>
        </div>
      </Field>
      <button className="save-btn" disabled={!firstName.trim() || busy} onClick={handleSave}>
        {busy ? 'Saving…' : 'Save'}
      </button>
      <button
        className="action-btn"
        style={{ width: '100%', marginTop: 12, color: 'var(--danger)' }}
        onClick={signOut}
      >
        Sign out
      </button>
    </Sheet>
  );
}
