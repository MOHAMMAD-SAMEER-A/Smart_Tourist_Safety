import { useState } from 'react';
import {
  Shield,
  AlertTriangle,
  BookOpen,
  Phone,
  Wifi,
  WifiOff,
  Battery,
  Moon,
  Sun,
  Copy,
  Check,
  MapPin,
} from 'lucide-react';
import { useSafety } from '../state/safetyStore';
import { useToast } from '../../components/ui/toastContext';
import { Badge } from '../../components/ui/Badge';
import { TRANSLATIONS } from '../../data/i18n';
import { packSMS } from '../offline/smsPacker';
import { formatCoords } from '../../lib/format';
import { DigitalIdCard } from './DigitalIdCard';
import { SOSControls } from '../sos/SOSControls';

type CompanionTab = 'safety' | 'sos' | 'toolkit';

function ScoreBar({ label, value }: { label: string; value: number }) {
  const barColor =
    value >= 72 ? 'bg-emerald-500' : value >= 45 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-ink-secondary">{label}</span>
        <span className="font-mono font-semibold text-ink-primary">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export function TouristCompanion({ framed = false }: { framed?: boolean }) {
  const {
    state,
    destination,
    tourist,
    riskBreakdown,
    toggleOfflineSim,
    setNightFactor,
  } = useSafety();
  const { pushToast } = useToast();
  const t = TRANSLATIONS[state.language];

  const [tab, setTab] = useState<CompanionTab>('safety');
  const [copiedSms, setCopiedSms] = useState(false);

  const smsPacket = packSMS({
    status: tourist.status,
    lat: tourist.lat,
    lng: tourist.lng,
    alt: tourist.alt,
    battery: tourist.battery,
  });

  const handleCopySms = () => {
    navigator.clipboard
      ?.writeText(smsPacket)
      .then(() => {
        setCopiedSms(true);
        pushToast({
          title: 'Offline SMS packet copied',
          description: smsPacket,
          tone: 'success',
        });
        window.setTimeout(() => setCopiedSms(false), 1800);
      })
      .catch(() => {
        pushToast({ title: 'Clipboard unavailable in this context', tone: 'warning' });
      });
  };

  const scoreTone =
    riskBreakdown.level === 'SAFE'
      ? 'text-emerald-600 dark:text-emerald-400'
      : riskBreakdown.level === 'CAUTION'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  const containerClass = framed
    ? 'mx-auto w-full min-w-0 lg:max-w-[390px] rounded-2xl lg:rounded-[2rem] border border-line-subtle lg:border-[6px] lg:border-slate-800 dark:lg:border-slate-700 bg-surface-panel shadow-sm lg:shadow-glass overflow-hidden flex flex-col'
    : 'panel w-full min-w-0 max-w-2xl mx-auto overflow-hidden flex flex-col';

  return (
    <section className={containerClass} aria-label="Tourist Companion View">
      {/* Compact mobile status header */}
      <div className="px-4 py-2.5 bg-surface-elevated border-b border-line-subtle flex items-center justify-between text-[11px] font-mono">
        <span className="font-semibold text-ink-primary flex items-center gap-1.5 truncate">
          <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
          {destination.name}
        </span>
        <div className="flex items-center gap-2 shrink-0 text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            {tourist.offlineSimulated ? (
              <WifiOff className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-emerald-500" />
            )}
            {tourist.offlineSimulated ? 'SMS' : '5G'}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Battery className="w-3.5 h-3.5" />
            {tourist.battery}%
          </span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div
        role="tablist"
        aria-label="Tourist Companion sections"
        className="grid grid-cols-3 gap-1 p-2 border-b border-line-subtle bg-surface-panel"
      >
        {(
          [
            { id: 'safety', label: 'ID & Score', Icon: Shield },
            { id: 'sos', label: 'SOS', Icon: AlertTriangle },
            { id: 'toolkit', label: 'Toolkit', Icon: BookOpen },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? 'bg-brand/15 text-brand border border-brand/30'
                  : 'text-ink-secondary hover:bg-surface-elevated border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable body */}
      <div className={`p-3.5 sm:p-4 space-y-4 overflow-y-auto ${framed ? 'lg:max-h-[780px]' : ''}`}>
        {tab === 'safety' && (
          <>
            <DigitalIdCard />

            {/* Live Safety Score Card */}
            <div className="panel-elevated p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-ink-primary block">
                    {t.safetyScore}
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted">
                    {formatCoords(tourist.lat, tourist.lng)}
                  </span>
                </div>
                <div className="text-right">
                  <div className={`text-3xl font-black font-mono leading-none ${scoreTone}`}>
                    {riskBreakdown.score}
                  </div>
                  <Badge
                    tone={
                      riskBreakdown.level === 'SAFE'
                        ? 'safe'
                        : riskBreakdown.level === 'CAUTION'
                          ? 'caution'
                          : 'danger'
                    }
                    className="mt-1"
                  >
                    {riskBreakdown.level}
                  </Badge>
                </div>
              </div>

              <p className="text-xs text-ink-secondary leading-relaxed rounded-lg bg-surface-panel border border-line-subtle p-2.5">
                {riskBreakdown.advisory}
              </p>

              <div className="space-y-2 pt-1">
                <ScoreBar label="Terrain & Weather" value={riskBreakdown.terrainWeatherScore} />
                <ScoreBar label="Crowd Comfort" value={riskBreakdown.crowdScore} />
                <ScoreBar label="Night-Time Safety" value={riskBreakdown.nightScore} />
                <ScoreBar label="Emergency Proximity" value={riskBreakdown.proximityScore} />
              </div>

              {riskBreakdown.zonePenalty > 0 && (
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  Active geofence penalty: -{riskBreakdown.zonePenalty} pts ({riskBreakdown.activeZoneName})
                </p>
              )}

              {riskBreakdown.nearestFacility && (
                <div className="pt-2 border-t border-line-subtle flex items-center justify-between text-[11px]">
                  <span className="text-ink-muted truncate">
                    Nearest: <strong className="text-ink-primary">{riskBreakdown.nearestFacility.name}</strong>
                  </span>
                  <span className="font-mono text-brand font-semibold shrink-0 ml-2">
                    {riskBreakdown.nearestFacilityKm?.toFixed(1)} km
                  </span>
                </div>
              )}

              {/* Context Simulation Toggles */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line-subtle">
                <button
                  type="button"
                  onClick={() => setNightFactor(!state.nightFactorEnabled)}
                  className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    state.nightFactorEnabled
                      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-line-subtle bg-surface-panel text-ink-secondary hover:bg-surface-muted'
                  }`}
                >
                  {state.nightFactorEnabled ? (
                    <Moon className="w-3.5 h-3.5" />
                  ) : (
                    <Sun className="w-3.5 h-3.5" />
                  )}
                  {state.nightFactorEnabled ? 'Night Risk ON' : 'Daytime Mode'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    toggleOfflineSim();
                    pushToast({
                      title: tourist.offlineSimulated
                        ? 'Cellular link restored'
                        : 'Dead-zone SMS mode active',
                      tone: tourist.offlineSimulated ? 'success' : 'warning',
                    });
                  }}
                  className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    tourist.offlineSimulated
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {tourist.offlineSimulated ? (
                    <WifiOff className="w-3.5 h-3.5" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5" />
                  )}
                  {tourist.offlineSimulated ? 'Restore Signal' : 'Drop Network'}
                </button>
              </div>
            </div>

            {/* Quick SOS jump button */}
            <button
              type="button"
              onClick={() => setTab('sos')}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-sm transition-colors inline-flex items-center justify-center gap-2"
            >
              <AlertTriangle className="w-4 h-4" />
              Open SOS Emergency & Check-In Timer
            </button>
          </>
        )}

        {tab === 'sos' && <SOSControls />}

        {tab === 'toolkit' && (
          <div className="space-y-3">
            {/* Local Emergency Helplines */}
            <div className="panel-elevated p-3.5 space-y-2.5">
              <h3 className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-brand" />
                {t.emergencyNumbers} ({destination.country})
              </h3>
              <div className="space-y-2">
                {destination.emergencyContacts.map((contact) => (
                  <div
                    key={contact.number + contact.label}
                    className="rounded-lg bg-surface-panel border border-line-subtle px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-primary">{contact.label}</p>
                      <p className="text-[11px] text-ink-muted truncate">{contact.description}</p>
                    </div>
                    <span className="font-mono text-sm font-bold text-brand shrink-0">
                      {contact.number}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Compressed Offline SMS Telemetry Packer */}
            <div className="panel-elevated p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-ink-primary">Offline SMS Packer</h3>
                <Badge tone="neutral">{smsPacket.length} / 40 chars</Badge>
              </div>
              <div className="rounded-lg bg-surface-panel border border-line-subtle p-2.5 flex items-center justify-between gap-2">
                <code className="font-mono text-xs font-bold text-brand break-all">
                  {smsPacket}
                </code>
                <button
                  type="button"
                  onClick={handleCopySms}
                  aria-label="Copy compressed SMS packet"
                  className="p-1.5 rounded-md border border-line-strong hover:bg-surface-muted text-ink-primary shrink-0"
                >
                  {copiedSms ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-ink-muted leading-snug">
                Paste into the Command Center SMS Decoder to simulate low-bandwidth satellite relay recovery.
              </p>
            </div>

            {/* Multilingual Emergency Phrasebook */}
            <div className="panel-elevated p-3.5 space-y-2.5">
              <h3 className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-brand" />
                {t.phrasebookTitle}
              </h3>
              <div className="space-y-2">
                {t.phrasebook.map((phrase) => (
                  <div
                    key={phrase.category + phrase.english}
                    className="rounded-lg bg-surface-panel border border-line-subtle p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="brand">{phrase.category}</Badge>
                      <span className="text-[10px] text-ink-muted">{phrase.english}</span>
                    </div>
                    <p className="text-xs font-semibold text-ink-primary">{phrase.local}</p>
                    <p className="text-[11px] italic text-ink-muted">{phrase.pronunciation}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Device Logs */}
            <div className="panel-elevated p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-ink-primary">Device Activity Log</h3>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-[11px]">
                {tourist.deviceLogs.map((log) => (
                  <div
                    key={log.id}
                    className="border-l-2 border-brand/40 pl-2 py-0.5 text-ink-secondary"
                  >
                    <span className="font-mono text-ink-muted mr-1.5">[{log.time}]</span>
                    {log.message}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
