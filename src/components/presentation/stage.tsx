import type { ReactNode } from 'react';
import type { HashedCertificate } from '@/lib/audit/certificate';
import type { DemoData } from '@/components/presentation/demoData';

export interface SceneProps {
  t: number;
  demo: DemoData;
  certificate: HashedCertificate | null;
  certError: boolean;
}

export function Reveal({ t, at, children, className = '', from = 'up' }: { t: number; at: number; children: ReactNode; className?: string; from?: 'up' | 'left' | 'none' }) {
  const shown = t >= at;
  const offset = from === 'up' ? 'translate-y-6' : from === 'left' ? '-translate-x-8' : '';
  return (
    <div className={`transition-all duration-700 ease-out ${shown ? 'translate-x-0 translate-y-0 opacity-100' : `${offset} opacity-0`} ${className}`}>
      {children}
    </div>
  );
}

export function Kicker({ t, index, children }: { t: number; index: string; children: ReactNode }) {
  return (
    <Reveal t={t} at={0} from="left">
      <p className="mb-8 flex items-center gap-4 font-mono text-[22px] uppercase tracking-[0.2em] text-paper/60">
        <span className="bg-signal px-3 py-1 font-semibold text-paper">{index}</span>
        {children}
      </p>
    </Reveal>
  );
}

export function Headline({ t, at = 200, children }: { t: number; at?: number; children: ReactNode }) {
  return (
    <Reveal t={t} at={at}>
      <h2 className="text-[76px] font-extrabold uppercase leading-[1.02] tracking-tight">{children}</h2>
    </Reveal>
  );
}

export function Typed({ t, at, text, cps = 60, className = '' }: { t: number; at: number; text: string; cps?: number; className?: string }) {
  const count = Math.max(0, Math.min(text.length, Math.floor(((t - at) / 1000) * cps)));
  return (
    <span className={className}>
      {text.slice(0, count)}
      {count < text.length && t >= at && <span className="inline-block h-[1em] w-[0.55em] translate-y-[0.15em] bg-signal" />}
    </span>
  );
}

export function CheckRow({ t, at, label, value, pass = true }: { t: number; at: number; label: string; value: string; pass?: boolean }) {
  return (
    <Reveal t={t} at={at} from="left">
      <div className="grid grid-cols-[48px_380px_1fr] items-center border-b border-paper/20 py-4 font-mono text-[22px]">
        <span className={`flex h-8 w-8 items-center justify-center text-[18px] font-semibold ${pass ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
          {pass ? '✓' : '✕'}
        </span>
        <span className="uppercase tracking-wider text-paper/60">{label}</span>
        <span className="truncate text-paper">{value}</span>
      </div>
    </Reveal>
  );
}
