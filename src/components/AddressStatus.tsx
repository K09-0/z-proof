import { Check, ShieldCheck, ShieldOff, X } from 'lucide-react';
import type { AddressAnalysis, Network } from '@/lib/zcash/address';

const RECEIVER_LABEL: Record<string, string> = {
  orchard: 'ORCHARD',
  sapling: 'SAPLING',
  p2pkh: 'P2PKH',
  p2sh: 'P2SH',
  unknown: 'UNKNOWN',
};

function headline(a: AddressAnalysis): { text: string; danger: boolean } {
  switch (a.kind) {
    case 'unified': {
      const hasOrchard = a.receivers.some((r) => r.type === 'orchard');
      if (!a.valid || hasOrchard) return { text: 'SHIELDED (UNIFIED / ORCHARD) — OPTIMAL PRIVACY', danger: false };
      return { text: 'SHIELDED (UNIFIED / SAPLING) — NO ORCHARD RECEIVER', danger: false };
    }
    case 'sapling':
      return { text: 'SHIELDED (SAPLING)', danger: false };
    case 'tex':
      return { text: 'TRANSPARENT-SOURCE ONLY (TEX) — NO PRIVACY', danger: true };
    default:
      return { text: 'TRANSPARENT ADDRESS — NO PRIVACY', danger: true };
  }
}

export function AddressStatus({ analysis, empty, network }: { analysis: AddressAnalysis; empty: boolean; network: Network }) {
  if (empty) {
    const hint = network === 'mainnet' ? 'u1 / zs1 / t1 / t3' : 'utest1 / ztestsapling1 / tm / t2';
    return <p className="label text-paper/40">Awaiting {network} address — {hint} prefixes detected live</p>;
  }

  if (!analysis.kind) {
    return (
      <div className="flex items-center gap-2 border border-signal px-4 py-3 font-mono text-xs uppercase tracking-wider text-signal animate-enter">
        <X size={14} strokeWidth={2.5} /> {analysis.error}
      </div>
    );
  }

  const { text, danger } = headline(analysis);
  const Icon = danger ? ShieldOff : ShieldCheck;

  return (
    <div className={`border animate-enter ${danger ? 'border-signal' : 'border-paper'}`}>
      <div
        className={`flex items-start gap-3 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider ${
          danger ? 'bg-signal text-paper' : 'bg-paper text-ink'
        }`}
      >
        <Icon size={16} strokeWidth={2.5} className="mt-px shrink-0" />
        <span>{text}</span>
      </div>
      <dl className="grid grid-cols-2 font-mono text-[11px] uppercase tracking-wider sm:grid-cols-3">
        <div className="border-r border-paper/20 px-4 py-2">
          <dt className="text-paper/50">Network</dt>
          <dd className={analysis.network === 'mainnet' ? 'text-paper' : 'text-signal'}>{analysis.network}</dd>
        </div>
        <div className="px-4 py-2 sm:border-r sm:border-paper/20">
          <dt className="text-paper/50">Checksum</dt>
          <dd className={`flex items-center gap-1 ${analysis.valid ? 'text-paper' : 'text-signal'}`}>
            {analysis.valid ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
            {analysis.valid ? 'Verified' : 'Invalid'}
          </dd>
        </div>
        <div className="col-span-2 border-t border-paper/20 px-4 py-2 sm:col-span-1 sm:border-t-0">
          <dt className="text-paper/50">Receivers</dt>
          <dd>
            {analysis.kind === 'unified'
              ? analysis.receivers.map((r) => RECEIVER_LABEL[r.type]).join(' + ') || '—'
              : analysis.kind.toUpperCase()}
          </dd>
        </div>
      </dl>
      {analysis.network && analysis.network !== network && (
        <p className="border-t border-signal/50 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-signal">
          Network mismatch — this is a {analysis.network} address, but {network} is selected
        </p>
      )}
      {!analysis.valid && analysis.error && (
        <p className="border-t border-signal/50 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-signal">
          {analysis.error}
        </p>
      )}
    </div>
  );
}
