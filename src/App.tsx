import { lazy, Suspense } from 'react';
import {
  Shield,
  Columns2,
  LayoutDashboard,
  Smartphone,
  Sun,
  Moon,
  Globe,
  RotateCcw,
  Wifi,
  WifiOff,
  Info,
} from 'lucide-react';
import { SafetyProvider } from './features/state/SafetyContext';
import { useSafety } from './features/state/safetyStore';
import { ToastProvider } from './components/ui/ToastProvider';
import { useToast } from './components/ui/toastContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { PanelSkeleton } from './components/ui/Skeleton';
import { TouristCompanion } from './features/tourist/TouristCompanion';
import { OfflineBanner } from './features/offline/OfflineBanner';
import { useTheme } from './hooks/useTheme';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { DESTINATION_PRESETS } from './data/destinations';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from './data/i18n';
import type { AppViewMode, DestinationId, LanguageCode } from './types/safety';

const CommandCenter = lazy(() => import('./features/command-center/CommandCenter'));

function AppShell() {
  const {
    state,
    destination,
    tourist,
    openIncidentCount,
    setViewMode,
    setLanguage,
    selectDestination,
    toggleOfflineSim,
    resetDemo,
  } = useSafety();
  const { theme, toggleTheme } = useTheme();
  const browserOnline = useOnlineStatus();
  const { pushToast } = useToast();

  const t = TRANSLATIONS[state.language];

  const handleDestinationChange = (id: DestinationId) => {
    selectDestination(id);
    const next = DESTINATION_PRESETS.find((d) => d.id === id);
    if (next) {
      pushToast({
        title: `Switched to ${next.name} (${next.country})`,
        description: `Helpline ${next.emergencyContacts[0]?.number ?? '112'} · ${next.zones.length} geofence zones loaded.`,
        tone: 'info',
      });
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-surface-canvas text-ink-primary">
      {/* Persistent Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-line-subtle bg-surface-panel/90 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold tracking-tight text-ink-primary truncate">
                  KAVACH Global
                </h1>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-brand/15 text-brand text-[10px] font-mono font-bold">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-ink-muted truncate">
                Smart Tourist Safety & Travel Risk Intelligence
              </p>
            </div>
          </div>

          {/* Instant Persona View Switcher */}
          <nav
            aria-label="Workspace view switcher"
            className="flex items-center gap-1 bg-surface-elevated border border-line-subtle p-1 rounded-xl"
          >
            {(
              [
                { id: 'split', label: t.splitDemo, Icon: Columns2, desktopOnly: true },
                { id: 'command', label: t.commandCenter, Icon: LayoutDashboard, desktopOnly: false },
                { id: 'tourist', label: t.touristCompanion, Icon: Smartphone, desktopOnly: false },
              ] as { id: AppViewMode; label: string; Icon: typeof Shield; desktopOnly: boolean }[]
            ).map(({ id, label, Icon, desktopOnly }) => {
              const active = state.viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`relative items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    desktopOnly ? 'hidden lg:inline-flex' : 'inline-flex'
                  } ${
                    active
                      ? 'bg-surface-panel text-brand shadow-sm border border-line-subtle'
                      : 'text-ink-secondary hover:text-ink-primary border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {id === 'command' && openIncidentCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0 rounded-full bg-red-500 text-white text-[10px] font-mono font-bold leading-4">
                      {openIncidentCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Controls: Language, Theme, Online status, Reset */}
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="language-select">
              Select language
            </label>
            <select
              id="language-select"
              value={state.language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              aria-label="Language"
              className="rounded-lg border border-line-strong bg-surface-elevated px-2 py-1.5 text-xs font-semibold text-ink-primary"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} · {opt.nativeName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-lg border border-line-strong bg-surface-elevated hover:bg-surface-muted text-ink-primary transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                resetDemo();
                pushToast({
                  title: 'Demo state reset',
                  description: 'Fresh seed incidents and SHA-256 Genesis ledger restored.',
                  tone: 'info',
                });
              }}
              aria-label="Reset demo data"
              title="Reset demo state"
              className="p-2 rounded-lg border border-line-strong bg-surface-elevated hover:bg-surface-muted text-ink-primary transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold ${
                browserOnline && !tourist.offlineSimulated
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
              }`}
            >
              {browserOnline && !tourist.offlineSimulated ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  LIVE
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  OFFLINE
                </>
              )}
            </span>
          </div>
        </div>

        {/* One-Click India-First + Global Destination Presets */}
        <div className="border-t border-line-subtle bg-surface-elevated/45">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-semibold text-ink-muted inline-flex items-center gap-1 shrink-0 mr-1">
              <Globe className="w-3.5 h-3.5 text-brand" />
              Region:
            </span>
            {DESTINATION_PRESETS.map((preset) => {
              const active = preset.id === destination.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleDestinationChange(preset.id)}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-brand text-white border-brand shadow-sm'
                      : 'bg-surface-panel text-ink-secondary border-line-subtle hover:border-line-strong hover:text-ink-primary'
                  }`}
                >
                  {preset.name}
                  <span className={`ml-1.5 text-[10px] font-mono ${active ? 'text-white/85' : 'text-ink-muted'}`}>
                    {preset.emergencyContacts[0]?.number}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Online/Offline Fallback Banner */}
      <OfflineBanner
        browserOnline={browserOnline}
        simulatedOffline={tourist.offlineSimulated}
        language={state.language}
        onRestoreOnline={toggleOfflineSim}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full min-w-0 mx-auto px-3 sm:px-6 py-4 sm:py-5 overflow-x-hidden">
        {/* Destination Headline Advisory Strip */}
        <div className="mb-4 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 text-xs min-w-0">
          <p className="text-ink-primary min-w-0 break-words">
            <strong className="text-brand mr-1.5">{destination.name} Advisory:</strong>
            {destination.headlineAdvisory}
          </p>
          <span className="font-mono text-[11px] font-semibold text-ink-secondary break-words">
            {destination.emergencyContacts.map((c) => `${c.label} ${c.number}`).join(' · ')}
          </span>
        </div>

        {/* Desktop Split Demo (falls back gracefully to single-column stack on mobile) */}
        {state.viewMode === 'split' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            <div className="min-w-0 lg:col-span-4 lg:sticky lg:top-[132px]">
              <ErrorBoundary label="Tourist Companion">
                <TouristCompanion framed />
              </ErrorBoundary>
            </div>
            <div className="min-w-0 lg:col-span-8">
              <ErrorBoundary label="Command Center">
                <Suspense fallback={<PanelSkeleton height="h-[540px]" />}>
                  <CommandCenter theme={theme} compact />
                </Suspense>
              </ErrorBoundary>
            </div>
          </div>
        )}

        {state.viewMode === 'command' && (
          <ErrorBoundary label="Command Center">
            <Suspense fallback={<PanelSkeleton height="h-[540px]" />}>
              <CommandCenter theme={theme} />
            </Suspense>
          </ErrorBoundary>
        )}

        {state.viewMode === 'tourist' && (
          <ErrorBoundary label="Tourist Companion">
            <TouristCompanion />
          </ErrorBoundary>
        )}
      </main>

      {/* Accessible Footer + Simulated Dispatch Disclaimer */}
      <footer className="border-t border-line-subtle bg-surface-panel/80 px-4 sm:px-6 py-3 mt-6">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-ink-muted">
          <p className="inline-flex items-start gap-1.5 min-w-0">
            <Info className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
            <span>{t.demoDisclaimer}</span>
          </p>
          <p className="font-mono">
            KAVACH Global · React 19 · TypeScript · Leaflet · SHA-256 Ledger
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary label="Application Root">
      <ToastProvider>
        <SafetyProvider>
          <AppShell />
        </SafetyProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
