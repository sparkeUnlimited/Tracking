import { lazy, Suspense, useEffect, useState } from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { useEntries } from './hooks/useEntries';
import { useProfile } from './hooks/useProfile';
import { Home, type SheetKind } from './pages/Home';
import { History } from './pages/History';
import { SettingsSheet } from './components/SettingsSheet';

const Report = lazy(() => import('./pages/Report').then((m) => ({ default: m.Report })));
import { EnergySheet, SleepSheet, SymptomSheet, FoodSheet } from './components/sheets';

type Tab = 'home' | 'history' | 'report';

function Shell({ signOut }: { signOut?: () => void }) {
  const entries = useEntries();
  const { profile, save: saveProfile } = useProfile();
  const [tab, setTab] = useState<Tab>('home');
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const sheetProps = {
    onClose: () => setSheet(null),
    onSaved: (msg: string) => {
      setSheet(null);
      setToast(msg);
    },
    onError: (msg: string) => setToast(msg),
  };

  return (
    <div className="app-shell">
      {tab === 'home' && <Home entries={entries} openSheet={setSheet} />}
      {tab === 'history' && <History entries={entries} onError={(m) => setToast(m)} />}
      {tab === 'report' && (
        <Suspense fallback={<p className="subtle">Loading report…</p>}>
          <Report entries={entries} profile={profile} openSettings={() => setSheet({ kind: 'settings' })} />
        </Suspense>
      )}

      <nav className="tab-bar no-print">
        <button className={`tab-btn ${tab === 'home' ? 'active' : ''}`} onClick={() => setTab('home')}>
          <span className="tab-ico">🏠</span>Home
        </button>
        <button
          className={`tab-btn ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <span className="tab-ico">📖</span>History
        </button>
        <button
          className={`tab-btn ${tab === 'report' ? 'active' : ''}`}
          onClick={() => setTab('report')}
        >
          <span className="tab-ico">📊</span>Report
        </button>
      </nav>

      {sheet?.kind === 'energy' && <EnergySheet initialContext={sheet.context} {...sheetProps} />}
      {sheet?.kind === 'sleep' && <SleepSheet {...sheetProps} />}
      {sheet?.kind === 'symptom' && <SymptomSheet {...sheetProps} />}
      {sheet?.kind === 'food' && <FoodSheet {...sheetProps} />}
      {sheet?.kind === 'settings' && (
        <SettingsSheet profile={profile} save={saveProfile} signOut={signOut} {...sheetProps} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default function App() {
  return (
    <Authenticator
      components={{
        Header: () => (
          <div className="auth-brand">
            <div className="brand-emoji">🔋</div>
            <h1>Recharge</h1>
            <p className="subtle">Track sleep, energy, and how you're feeling</p>
          </div>
        ),
      }}
    >
      {({ signOut }) => <Shell signOut={signOut} />}
    </Authenticator>
  );
}
