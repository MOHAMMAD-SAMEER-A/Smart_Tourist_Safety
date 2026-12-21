import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertOctagon,
  ShieldCheck,
  Clock,
  Radio,
  MapPin,
  SlidersHorizontal,
  RotateCcw,
  CheckCircle2,
  Send,
  Eye,
} from 'lucide-react';
import { useSafety } from '../state/safetyStore';
import { useToast } from '../../components/ui/toastContext';
import { Badge } from '../../components/ui/Badge';
import { PanelSkeleton } from '../../components/ui/Skeleton';
import { RiskMap } from '../map/RiskMap';
import { AuditInspector } from '../blockchain/AuditInspector';
import { packSMS } from '../offline/smsPacker';
import { formatCoords, formatDuration } from '../../lib/format';
import type { IncidentStatus, ThemeMode, ZoneSeverity } from '../../types/safety';

const AnalyticsCharts = lazy(() => import('./AnalyticsCharts'));

const NEXT_STATUS_ACTION: Record<
  IncidentStatus,
  { next: IncidentStatus; label: string; tone: string } | null
> = {
  OPEN: {
    next: 'ACKNOWLEDGED',
    label: 'Acknowledge',
    tone: 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25',
  },
  ACKNOWLEDGED: {
    next: 'DISPATCHED',
    label: 'Dispatch Team',
    tone: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/25',
  },
  DISPATCHED: {
    next: 'RESOLVED',
    label: 'Mark Resolved',
    tone: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25',
  },
  RESOLVED: null,
};

export default function CommandCenter({
  theme,
  compact = false,
}: {
  theme: ThemeMode;
  compact?: boolean;
}) {
  const {
    state,
    destination,
    tourist,
    effectiveZones,
    riskBreakdown,
    chainVerification,
    updateIncidentStatus,
    toggleZone,
    setZoneSeverity,
    resetZones,
    decodeSMS,
  } = useSafety();
  const { pushToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'RESOLVED'>('ALL');
  const [regionFilter, setRegionFilter] = useState<'CURRENT' | 'ALL'>('ALL');
  const [smsInput, setSmsInput] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filteredIncidents = state.incidents.filter((inc) => {
    if (regionFilter === 'CURRENT' && inc.destinationId !== destination.id) return false;
    if (statusFilter === 'ACTIVE' && inc.status === 'RESOLVED') return false;
    if (statusFilter === 'RESOLVED' && inc.status !== 'RESOLVED') return false;
    return true;
  });

  const activeCount = state.incidents.filter((i) => i.status !== 'RESOLVED').length;
  const resolvedWithTime = state.incidents.filter((i) => i.resolvedAt);
  const avgSlaMs =
    resolvedWithTime.length > 0
      ? resolvedWithTime.reduce(
          (acc, inc) => acc + ((inc.resolvedAt ?? inc.createdAt) - inc.createdAt),
          0
        ) / resolvedWithTime.length
      : 0;

  const handleDecodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!smsInput.trim()) return;
    const ok = decodeSMS(smsInput);
    if (ok) {
      pushToast({
        title: 'Offline SMS decoded & mapped',
        description: `Coordinates updated from ${smsInput.trim().toUpperCase()}`,
        tone: 'success',
      });
      setSmsInput('');
    } else {
      pushToast({
        title: 'Invalid SMS format',
        description: 'Expected format: SOS#9920N78119E#A86B58',
        tone: 'danger',
      });
    }
  };

  const handleLoadSampleSms = () => {
    const sample = packSMS({
      status: 'SOS',
      lat: tourist.lat + 0.004,
      lng: tourist.lng + 0.004,
      alt: tourist.alt,
      battery: tourist.battery,
    });
    setSmsInput(sample);
    pushToast({ title: 'Sample SMS packet loaded', description: sample, tone: 'info' });
  };

  return (
    <div className="space-y-5 min-w-0 w-full">
      {/* KPI Metrics Row */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-2 xl:grid-cols-4' : 'grid-cols-2 lg:grid-cols-4'}`}>
        <div className="panel p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-ink-muted">Active Alerts</p>
            <p className={`text-2xl font-black font-mono mt-0.5 ${activeCount > 0 ? 'text-red-500' : 'text-ink-primary'}`}>
              {activeCount}
            </p>
            <p className="text-[11px] text-ink-muted mt-0.5">Open / Dispatching</p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeCount > 0 ? 'bg-red-500/15 text-red-500' : 'bg-surface-elevated text-ink-muted'}`}>
            <AlertOctagon className="w-5 h-5" />
          </div>
        </div>

        <div className="panel p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-ink-muted">Region Safety</p>
            <p className="text-2xl font-black font-mono mt-0.5 text-ink-primary">
              {riskBreakdown.score}
              <span className="text-sm font-medium text-ink-muted">/100</span>
            </p>
            <p className="text-[11px] text-ink-muted mt-0.5 truncate">{destination.name}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-brand flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
        </div>

        <div className="panel p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-ink-muted">Avg Resolution SLA</p>
            <p className="text-2xl font-black font-mono mt-0.5 text-ink-primary">
              {avgSlaMs > 0 ? formatDuration(avgSlaMs) : '—'}
            </p>
            <p className="text-[11px] text-ink-muted mt-0.5">{resolvedWithTime.length} resolved</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="panel p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-ink-muted">Ledger Integrity</p>
            <p className={`text-2xl font-black font-mono mt-0.5 ${chainVerification.isValid ? 'text-emerald-500' : 'text-red-500'}`}>
              {chainVerification.isValid ? 'OK' : 'FAIL'}
            </p>
            <p className="text-[11px] text-ink-muted mt-0.5">
              {state.blockchain.length} SHA-256 blocks
            </p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${chainVerification.isValid ? 'bg-emerald-500/15 text-emerald-500' : 'bg-red-500/15 text-red-500'}`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Map + Right Control Column */}
      <div className={`grid gap-5 items-start ${compact ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'}`}>
        <div className={compact ? '' : 'xl:col-span-8'}>
          <RiskMap theme={theme} compact={compact} />
        </div>

        <div className={`space-y-5 ${compact ? 'grid grid-cols-1 md:grid-cols-2 gap-4 space-y-0' : 'xl:col-span-4'}`}>
          {/* Geofence & Hazard Manager */}
          <section className="panel p-4 space-y-3" aria-labelledby="geofence-heading">
            <div className="flex items-center justify-between gap-2 border-b border-line-subtle pb-2.5">
              <h2 id="geofence-heading" className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-brand" />
                Geofence & Hazard Manager
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetZones();
                  pushToast({ title: 'Geofence zones reset to preset defaults', tone: 'info' });
                }}
                aria-label="Reset geofence zones"
                className="text-[11px] font-semibold text-ink-muted hover:text-ink-primary inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="space-y-2.5">
              {effectiveZones.map((zone) => (
                <div
                  key={zone.id}
                  className="panel-elevated p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-primary leading-snug">
                        {zone.name}
                      </p>
                      <p className="text-[11px] text-ink-muted leading-snug mt-0.5">
                        Penalty -{zone.riskPenalty} pts when inside
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={zone.active}
                      aria-label={`Toggle ${zone.name}`}
                      onClick={() => {
                        toggleZone(zone.id);
                        pushToast({
                          title: `${zone.name} ${zone.active ? 'disabled' : 'enabled'}`,
                          description: 'Tourist Safety Score recalculated live.',
                          tone: 'info',
                        });
                      }}
                      className={`shrink-0 w-10 h-5 rounded-full transition-colors relative ${
                        zone.active ? 'bg-brand' : 'bg-surface-muted'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white shadow absolute top-0.5 transition-transform ${
                          zone.active ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {(['SAFE', 'CAUTION', 'RESTRICTED'] as ZoneSeverity[]).map((sev) => (
                      <button
                        key={sev}
                        type="button"
                        onClick={() => {
                          setZoneSeverity(zone.id, sev);
                          pushToast({
                            title: `${zone.name} → ${sev}`,
                            description: 'Map polygon & Safety Score updated.',
                            tone: sev === 'RESTRICTED' ? 'warning' : 'info',
                          });
                        }}
                        className={`flex-1 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                          zone.severity === sev
                            ? sev === 'SAFE'
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                              : sev === 'CAUTION'
                                ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-300'
                                : 'bg-red-500/20 border-red-500 text-red-700 dark:text-red-300'
                            : 'bg-surface-panel border-line-subtle text-ink-muted hover:text-ink-primary'
                        }`}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Offline SMS Telemetry Decoder */}
          <section className="panel p-4 space-y-3" aria-labelledby="sms-decoder-heading">
            <h2 id="sms-decoder-heading" className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-brand" />
              Offline SMS Telemetry Decoder
            </h2>
            <p className="text-[11px] text-ink-muted leading-snug">
              Decode compressed low-bandwidth satellite SMS strings to plot stranded travelers on the map and log an audit block.
            </p>
            <form onSubmit={handleDecodeSubmit} className="space-y-2">
              <input
                id="sms-decoder-input"
                name="smsPayload"
                type="text"
                value={smsInput}
                onChange={(e) => setSmsInput(e.target.value)}
                placeholder="SOS#9920N78119E#A86B58"
                aria-label="Compressed SMS telemetry payload"
                className="w-full rounded-lg bg-surface-elevated border border-line-strong px-3 py-2 text-xs font-mono text-ink-primary placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 px-3 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Decode & Plot
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleSms}
                  className="py-2 px-3 rounded-lg border border-line-strong bg-surface-elevated hover:bg-surface-muted text-ink-primary text-xs font-semibold transition-colors"
                >
                  Sample
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* Live Incident Triage Feed */}
      <section className="panel p-5 space-y-4" aria-labelledby="triage-heading">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-line-subtle pb-3">
          <div>
            <h2 id="triage-heading" className="text-sm font-bold text-ink-primary flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand" />
              Live Incident & SOS Triage Feed
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Synced instantly across Tourist View and open browser tabs via BroadcastChannel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-line-subtle bg-surface-elevated p-0.5 text-[11px] font-semibold">
              {(['ALL', 'ACTIVE', 'RESOLVED'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    statusFilter === f
                      ? 'bg-surface-panel text-ink-primary shadow-sm'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRegionFilter((prev) => (prev === 'ALL' ? 'CURRENT' : 'ALL'))}
              className="px-2.5 py-1.5 rounded-lg border border-line-strong bg-surface-elevated text-[11px] font-semibold text-ink-primary inline-flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5 text-brand" />
              {regionFilter === 'ALL' ? 'All Regions' : destination.name}
            </button>
          </div>
        </div>

        {filteredIncidents.length === 0 ? (
          <p className="text-xs text-ink-muted text-center py-6">
            No incidents match the current filter.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredIncidents.map((inc) => {
              const nextAction = NEXT_STATUS_ACTION[inc.status];
              const elapsedMs = (inc.resolvedAt ?? nowTick) - inc.createdAt;
              const statusTone =
                inc.status === 'RESOLVED'
                  ? 'safe'
                  : inc.status === 'DISPATCHED'
                    ? 'brand'
                    : inc.status === 'ACKNOWLEDGED'
                      ? 'caution'
                      : 'danger';

              return (
                <article
                  key={inc.id}
                  className={`rounded-xl border p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 transition-colors ${
                    inc.status === 'OPEN'
                      ? 'border-red-500/35 bg-red-500/5'
                      : 'border-line-subtle bg-surface-elevated/60'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-brand">
                        {inc.referenceCode}
                      </span>
                      <Badge tone={statusTone}>{inc.status}</Badge>
                      <Badge tone={inc.severity === 'CRITICAL' ? 'danger' : 'caution'}>
                        {inc.severity}
                      </Badge>
                      <span className="text-[11px] font-mono text-ink-muted inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        SLA {formatDuration(elapsedMs)}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-ink-primary">{inc.title}</h3>
                    <p className="text-xs text-ink-secondary font-mono">
                      {inc.touristName} · {formatCoords(inc.lat, inc.lng)} · Block #
                      {inc.blockIndex ?? '—'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {nextAction ? (
                      <button
                        type="button"
                        onClick={() => {
                          updateIncidentStatus(inc.id, nextAction.next);
                          pushToast({
                            title: `${inc.referenceCode} → ${nextAction.next}`,
                            description: 'Status transition chained to SHA-256 audit ledger.',
                            tone: nextAction.next === 'RESOLVED' ? 'success' : 'info',
                          });
                        }}
                        className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${nextAction.tone}`}
                      >
                        {nextAction.label}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Closed
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lazy-loaded Recharts Analytics */}
      <Suspense fallback={<PanelSkeleton height="h-72" />}>
        <AnalyticsCharts
          incidents={state.incidents}
          zones={effectiveZones}
          theme={theme}
        />
      </Suspense>

      {/* Blockchain Audit Ledger Inspector */}
      <AuditInspector />
    </div>
  );
}
