import { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Link2,
  FlaskConical,
  RotateCcw,
  CheckCircle2,
  AlertOctagon,
} from 'lucide-react';
import { useSafety } from '../state/safetyStore';
import { useToast } from '../../components/ui/toastContext';
import { Badge } from '../../components/ui/Badge';
import { formatTime } from '../../lib/format';
import type { ChainVerificationResult } from '../../types/safety';

export function AuditInspector() {
  const { state, chainVerification, verifyChain, tamperChainForDemo, restoreChain } = useSafety();
  const { pushToast } = useToast();
  const [lastCheck, setLastCheck] = useState<ChainVerificationResult | null>(null);

  const activeResult = lastCheck ?? chainVerification;
  const blocks = [...state.blockchain].reverse();

  const handleVerify = () => {
    const res = verifyChain();
    setLastCheck(res);
    pushToast({
      title: res.isValid
        ? `Ledger Verified — ${res.totalBlocks} blocks intact`
        : `Tampering Detected at Block #${res.failedBlockIndex}`,
      description: res.isValid
        ? 'All FIPS 180-4 SHA-256 digests and prevHash links match.'
        : (res.errorDetails ?? 'Hash chain broken.'),
      tone: res.isValid ? 'success' : 'danger',
    });
  };

  const handleTamper = () => {
    const targetIdx = Math.max(0, state.blockchain.length - 1);
    tamperChainForDemo(targetIdx);
    setLastCheck(null);
    pushToast({
      title: `Block #${targetIdx} mutated for tamper test`,
      description: 'Payload changed without recalculating SHA-256 digest. Click Verify Chain to detect.',
      tone: 'warning',
    });
  };

  const handleRestore = () => {
    restoreChain();
    setLastCheck(null);
    pushToast({
      title: 'Ledger restored to clean state',
      description: 'Original payload restored — SHA-256 verification passing.',
      tone: 'success',
    });
  };

  return (
    <section className="panel p-4 sm:p-5 space-y-4 min-w-0 w-full overflow-hidden" aria-labelledby="audit-ledger-heading">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-line-subtle pb-3.5">
        <div>
          <h2 id="audit-ledger-heading" className="text-sm font-bold text-ink-primary flex items-center gap-2">
            <Link2 className="w-4 h-4 text-brand" />
            Tamper-Evident SHA-256 Audit Ledger
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Cryptographically chained log of Digital ID issuances, SOS escalations, check-ins, and dispatch transitions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={activeResult.isValid ? 'safe' : 'danger'}>
            {activeResult.isValid ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                {state.blockchain.length} Blocks · Valid
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5" />
                Broken @ #{activeResult.failedBlockIndex}
              </>
            )}
          </Badge>

          <button
            type="button"
            onClick={handleVerify}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verify Chain
          </button>

          {state.tamperedBlockIndex === null ? (
            <button
              type="button"
              onClick={handleTamper}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Tamper Test
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRestore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Ledger
            </button>
          )}
        </div>
      </div>

      {!activeResult.isValid && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Integrity check FAILED at Block #{activeResult.failedBlockIndex}</p>
            <p className="font-mono text-[11px] mt-0.5">{activeResult.errorDetails}</p>
          </div>
        </div>
      )}

      {/* Horizontal scrollable block chain */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {blocks.map((block) => {
          const isTampered =
            !activeResult.isValid && activeResult.failedBlockIndex === block.index;
          return (
            <article
              key={block.index}
              className={`shrink-0 w-72 rounded-xl border p-3.5 flex flex-col gap-2 transition-colors ${
                isTampered
                  ? 'border-red-500 bg-red-500/10 shadow-glow-danger'
                  : 'border-line-subtle bg-surface-elevated/70 hover:border-line-strong'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-brand">
                  BLOCK #{block.index}
                </span>
                <Badge tone={isTampered ? 'danger' : 'neutral'}>
                  {block.payload.event}
                </Badge>
              </div>

              <p className="text-xs text-ink-primary font-medium leading-snug line-clamp-2">
                {block.payload.summary}
              </p>

              <div className="text-[10px] font-mono text-ink-muted space-y-1 pt-1.5 border-t border-line-subtle mt-auto">
                <div className="flex justify-between gap-2">
                  <span>TIME</span>
                  <span className="text-ink-secondary">{formatTime(block.timestamp)}</span>
                </div>
                <div className="truncate">
                  <span className="text-ink-muted">PREV: </span>
                  <span className="text-ink-secondary">{block.prevHash.slice(0, 18)}…</span>
                </div>
                <div className="truncate">
                  <span className={isTampered ? 'text-red-500 font-bold' : 'text-brand font-semibold'}>
                    HASH:{' '}
                  </span>
                  <span className={isTampered ? 'text-red-500' : 'text-ink-primary'}>
                    {block.hash.slice(0, 18)}…
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
