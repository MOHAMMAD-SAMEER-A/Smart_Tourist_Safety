import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Share2,
  X,
  Timer,
  BellRing,
} from 'lucide-react';
import { useSafety } from '../state/safetyStore';
import { useToast } from '../../components/ui/toastContext';
import { TRANSLATIONS } from '../../data/i18n';
import { formatCoords, formatDuration } from '../../lib/format';
import { Badge } from '../../components/ui/Badge';

export function SOSControls() {
  const {
    state,
    destination,
    tourist,
    chainVerification,
    triggerSOS,
    startCheckIn,
    completeCheckIn,
    triggerCheckInOverdue,
  } = useSafety();
  const { pushToast } = useToast();
  const t = TRANSLATIONS[state.language];

  const [countdown, setCountdown] = useState<number | null>(null);
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [copiedCard, setCopiedCard] = useState(false);
  const [selectedInterval, setSelectedInterval] = useState(15);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const latestActiveIncident = state.incidents.find(
    (inc) => inc.touristId === tourist.id && inc.status !== 'RESOLVED'
  );

  // Tick every second when check-in timer is armed
  useEffect(() => {
    if (!tourist.checkInActive || !tourist.checkInDeadline) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [tourist.checkInActive, tourist.checkInDeadline]);

  // 3-second cancelable SOS countdown
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      triggerSOS({
        source: 'MANUAL_SOS',
        title: `Manual SOS Emergency (${destination.name})`,
        severity: 'CRITICAL',
      });
      pushToast({
        title: 'SOS Dispatched to Command Center',
        description: `Coordinates captured & chained to ledger (${destination.name}).`,
        tone: 'danger',
      });
      return;
    }

    const timer = window.setTimeout(() => setCountdown((prev) => (prev === null ? null : prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, destination.name, pushToast, triggerSOS]);

  const stopHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHolding(false);
    setHoldProgress(0);
  };

  const startHold = () => {
    if (countdown !== null) return;
    setHolding(true);
    holdStartRef.current = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(100, Math.round((elapsed / 1500) * 100));
      setHoldProgress(pct);
      if (pct >= 100) {
        stopHold();
        triggerSOS({
          source: 'MANUAL_SOS',
          title: `Hold-Triggered SOS Emergency (${destination.name})`,
          severity: 'CRITICAL',
        });
        pushToast({
          title: 'Hold SOS Activated',
          description: 'Emergency incident logged to SHA-256 ledger & synced live.',
          tone: 'danger',
        });
      }
    }, 50);
  };

  const handleQuickTap = () => {
    if (countdown !== null) {
      setCountdown(null);
      pushToast({ title: 'SOS countdown cancelled', tone: 'info' });
      return;
    }
    setCountdown(3);
  };

  const remainingMs =
    tourist.checkInActive && tourist.checkInDeadline
      ? Math.max(0, tourist.checkInDeadline - nowTick)
      : 0;

  const shareText = latestActiveIncident
    ? [
        `KAVACH EMERGENCY CARD [SIMULATED DEMO]`,
        `Ref: ${latestActiveIncident.referenceCode}`,
        `Traveler: ${tourist.name} (${tourist.did})`,
        `Destination: ${destination.name}, ${destination.country}`,
        `Coordinates: ${formatCoords(latestActiveIncident.lat, latestActiveIncident.lng, 5)}`,
        `Emergency Helpline: ${destination.emergencyContacts[0]?.number ?? '112'}`,
        `Ledger Block: #${latestActiveIncident.blockIndex ?? 'pending'} (${chainVerification.isValid ? 'Verified' : 'Check Needed'})`,
      ].join('\n')
    : '';

  const handleCopyCard = () => {
    if (!shareText) return;
    navigator.clipboard
      ?.writeText(shareText)
      .then(() => {
        setCopiedCard(true);
        pushToast({ title: 'Shareable emergency card copied', tone: 'success' });
        window.setTimeout(() => setCopiedCard(false), 2000);
      })
      .catch(() => {
        pushToast({ title: 'Clipboard unavailable in this browser context', tone: 'warning' });
      });
  };

  return (
    <div className="space-y-3">
      {/* One-Tap / Hold SOS Card */}
      <div className="panel-elevated p-4 text-center space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            {t.sosTitle}
          </span>
          <Badge tone={latestActiveIncident ? 'danger' : 'safe'}>
            {latestActiveIncident ? 'ALERT ACTIVE' : 'STANDBY'}
          </Badge>
        </div>

        <div className="flex flex-col items-center py-1">
          <button
            type="button"
            onClick={handleQuickTap}
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            aria-label={countdown !== null ? 'Cancel SOS countdown' : 'Trigger SOS emergency alert'}
            className={`relative w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center font-bold transition-transform active:scale-95 select-none ${
              countdown !== null
                ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-lg'
                : latestActiveIncident
                  ? 'bg-red-600/20 border-red-500 text-red-600 dark:text-red-400 shadow-glow-danger'
                  : 'bg-red-600 hover:bg-red-500 border-red-400 text-white shadow-glow-danger'
            }`}
          >
            {latestActiveIncident && countdown === null && (
              <span className="absolute inset-0 rounded-full border-4 border-red-500 animate-pulse-ring pointer-events-none" />
            )}
            {holding && (
              <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="6"
                  strokeDasharray={`${holdProgress * 2.89} 289`}
                />
              </svg>
            )}
            {countdown !== null ? (
              <>
                <span className="text-3xl font-mono leading-none">{countdown}</span>
                <span className="text-[10px] uppercase tracking-wider mt-1 flex items-center gap-0.5">
                  <X className="w-3 h-3" /> Tap Cancel
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-7 h-7 mb-1" />
                <span className="text-[11px] tracking-wider uppercase leading-tight px-2">
                  {latestActiveIncident ? (
                    <>
                      Send
                      <br />
                      Update
                    </>
                  ) : (
                    'SOS'
                  )}
                </span>
              </>
            )}
          </button>

          <p className="text-[11px] text-ink-muted mt-2.5 max-w-[230px] leading-snug">
            {countdown !== null
              ? 'Dispatching in seconds — tap button again to cancel safely.'
              : t.sosHint}
          </p>
        </div>

        {/* Shareable Emergency Incident Card */}
        {latestActiveIncident && (
          <div className="text-left rounded-xl border border-red-500/35 bg-red-500/10 p-3 space-y-2 animate-slide-up">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5" />
                Emergency Incident Card
              </span>
              <span className="font-mono text-[10px] font-bold text-ink-primary">
                {latestActiveIncident.referenceCode}
              </span>
            </div>
            <div className="text-[11px] font-mono text-ink-secondary space-y-0.5">
              <div>{formatCoords(latestActiveIncident.lat, latestActiveIncident.lng, 4)}</div>
              <div>
                Block #{latestActiveIncident.blockIndex ?? '—'} · Helpline{' '}
                {destination.emergencyContacts[0]?.number ?? '112'}
              </div>
              {latestActiveIncident.smsPayload && (
                <div className="truncate text-brand font-semibold">
                  SMS: {latestActiveIncident.smsPayload}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleCopyCard}
              className="w-full py-1.5 rounded-lg bg-surface-panel border border-line-strong text-xs font-semibold text-ink-primary hover:bg-surface-muted transition-colors inline-flex items-center justify-center gap-1.5"
            >
              {copiedCard ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCard ? 'Copied Card' : 'Copy Shareable Card'}
            </button>
          </div>
        )}
      </div>

      {/* Trip Check-In Dead-Man Timer */}
      <div className="panel-elevated p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-brand" />
            {t.checkInTitle}
          </span>
          {tourist.checkInActive ? (
            <Badge tone="brand">
              <Clock className="w-3 h-3" />
              {formatDuration(remainingMs)}
            </Badge>
          ) : (
            <Badge tone="neutral">Idle</Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {[5, 15, 30, 60].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setSelectedInterval(mins)}
              className={`flex-1 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                selectedInterval === mins
                  ? 'bg-brand/15 border-brand text-brand'
                  : 'bg-surface-panel border-line-subtle text-ink-secondary hover:bg-surface-muted'
              }`}
            >
              {mins}m
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              startCheckIn(selectedInterval);
              pushToast({
                title: `Check-in timer armed (${selectedInterval}m)`,
                description: 'Auto-escalates if traveler misses check-in.',
                tone: 'info',
              });
            }}
            className="py-1.5 px-2.5 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            {tourist.checkInActive ? 'Reset Timer' : 'Arm Timer'}
          </button>

          <button
            type="button"
            onClick={() => {
              completeCheckIn();
              pushToast({
                title: 'Safe check-in recorded',
                description: 'New CHECK_IN block appended to audit ledger.',
                tone: 'success',
              });
            }}
            className="py-1.5 px-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition-colors inline-flex items-center justify-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Check In
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerCheckInOverdue();
            pushToast({
              title: 'Missed Check-In Escalated',
              description: 'Simulated dead-man timeout alerted Command Center.',
              tone: 'danger',
            });
          }}
          className="w-full py-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-semibold hover:bg-amber-500/20 transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <BellRing className="w-3.5 h-3.5" />
          Simulate Missed Check-In Alert
        </button>
      </div>
    </div>
  );
}
