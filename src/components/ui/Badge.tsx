import { type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'neutral' | 'brand' | 'safe' | 'caution' | 'danger' | 'restricted';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-surface-elevated text-ink-secondary border-line-strong',
  brand: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  safe: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  caution: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30',
  danger: 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30',
  restricted: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap',
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
