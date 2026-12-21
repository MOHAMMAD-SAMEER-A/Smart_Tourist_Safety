import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ShieldCheck, ShieldAlert, KeyRound, CalendarCheck } from 'lucide-react';
import { useSafety } from '../state/safetyStore';
import { generateRotatingToken } from '../blockchain/ledger';
import { TRANSLATIONS } from '../../data/i18n';
import { Badge } from '../../components/ui/Badge';

export function DigitalIdCard() {
  const { state, destination, tourist, chainVerification } = useSafety();
  const t = TRANSLATIONS[state.language];
  const [token, setToken] = useState(() => generateRotatingToken(tourist.did));
  const [qrSvg, setQrSvg] = useState<string>('');

  useEffect(() => {
    const refresh = () => {
      setToken(generateRotatingToken(tourist.did));
    };
    refresh();
    const id = window.setInterval(refresh, 15000);
    return () => window.clearInterval(id);
  }, [tourist.did]);

  useEffect(() => {
    let cancelled = false;
    const qrPayload = JSON.stringify({
      did: tourist.did,
      region: destination.countryCode,
      token,
      validUntil: tourist.validUntil,
    });

    QRCode.toString(qrPayload, {
      type: 'svg',
      margin: 1,
      width: 120,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setQrSvg('');
      });

    return () => {
      cancelled = true;
    };
  }, [tourist.did, tourist.validUntil, destination.countryCode, token]);

  return (
    <div className="rounded-2xl border border-line-strong bg-gradient-to-br from-sky-500/10 via-surface-elevated to-indigo-500/10 p-3.5 sm:p-4 space-y-3 overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-brand uppercase tracking-wide">
            {t.digitalIdTitle}
          </p>
          <h3 className="text-base font-bold text-ink-primary mt-0.5 truncate">{tourist.name}</h3>
          <p className="text-[11px] text-ink-muted">
            {tourist.nationality} · Passport ••••{tourist.passportLast4} · Blood {tourist.bloodGroup}
          </p>
        </div>
        <Badge tone={chainVerification.isValid ? 'safe' : 'danger'}>
          {chainVerification.isValid ? (
            <>
              <ShieldCheck className="w-3 h-3" />
              Verified
            </>
          ) : (
            <>
              <ShieldAlert className="w-3 h-3" />
              Tamper
            </>
          )}
        </Badge>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="w-24 h-24 shrink-0 rounded-xl bg-white p-1.5 shadow-sm border border-slate-200 flex items-center justify-center overflow-hidden"
          aria-label="Scannable Digital Tourist ID QR code"
        >
          {qrSvg ? (
            <div
              className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <span className="text-[10px] font-mono text-slate-500">QR</span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2 text-[11px]">
          <div>
            <span className="text-ink-muted block text-[10px] uppercase tracking-wider">
              Decentralized ID
            </span>
            <code
              title={tourist.did}
              className="block font-mono text-ink-primary font-semibold truncate text-[10.5px]"
            >
              {tourist.did}
            </code>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-brand font-semibold">
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>{token}</span>
          </div>
          <div className="flex items-center gap-1.5 text-ink-secondary">
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Valid thru {tourist.validUntil} · {destination.countryCode}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
