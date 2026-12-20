import { Check, FlaskConical, KeyRound, X } from 'lucide-react';
import type { SavedInvoice } from '@/hooks/useInvoiceHistory';
import type { ProofResult } from '@/lib/audit/proof';
import type { Network } from '@/lib/zcash/address';
import type { ViewingKeyAnalysis } from '@/lib/zcash/viewingKey';
import { normalizeAmount } from '@/lib/zcash/zip321';

export type InvoiceMode = 'saved' | 'manual';

interface Props {
  network: Network;
  viewingKey: string;
  keyAnalysis: ViewingKeyAnalysis;
  onViewingKey: (v: string) => void;
  onLoadSandbox: () => void;
  invoices: SavedInvoice[];
  mode: InvoiceMode;
  onMode: (m: InvoiceMode) => void;
  selectedId: string;
  onSelect: (id: string) => void;
  manualId: string;
  onManualId: (v: string) => void;
  manualAmount: string;
  onManualAmount: (v: string) => void;
  txJson: string;
  onTxJson: (v: string) => void;
  proof: ProofResult;
}

function Section({ index, title, aside, children }: { index: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-b border-paper/20 px-6 py-8 last:border-b-0 sm:px-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-signal">{index}</span>
          <span className="text-sm font-semibold uppercase tracking-[0.12em]">{title}</span>
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

const COMPONENT_LABEL: Record<string, string> = { orchard: 'ORCHARD FVK', sapling: 'SAPLING DFVK', p2pkh: 'TRANSPARENT', unknown: 'UNKNOWN' };

const KEY_PREFIX: Record<Network, string> = { mainnet: 'uview1', testnet: 'uviewtest1', regtest: 'uviewregtest1' };

function KeyStatus({ analysis, empty, network }: { analysis: ViewingKeyAnalysis; empty: boolean; network: Network }) {
  if (empty) return <p className="label text-paper/40">Awaiting {network} key — {KEY_PREFIX[network]}… prefix expected</p>;
  const ok = analysis.valid;
  return (
    <div className={`border animate-enter ${ok ? 'border-paper' : 'border-signal'}`}>
      <div className={`flex items-center gap-3 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider ${ok ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
        {ok ? <KeyRound size={15} strokeWidth={2.5} /> : <X size={15} strokeWidth={2.5} />}
        {ok ? 'UNIFIED FULL VIEWING KEY — STRUCTURE VERIFIED' : analysis.error}
      </div>
      {analysis.network && (
        <dl className="grid grid-cols-2 font-mono text-[11px] uppercase tracking-wider">
          <div className="border-r border-paper/20 px-4 py-2">
            <dt className="text-paper/50">Network</dt>
            <dd className={analysis.network === 'mainnet' ? 'text-paper' : 'text-signal'}>{analysis.network}</dd>
          </div>
          <div className="px-4 py-2">
            <dt className="text-paper/50">Components</dt>
            <dd>{analysis.components.map((c) => COMPONENT_LABEL[c.type]).join(' + ') || '—'}</dd>
          </div>
        </dl>
      )}
      {analysis.network && analysis.network !== network && (
        <p className="border-t border-signal/50 px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-signal">
          Network mismatch — {analysis.network} key, but {network} is selected
        </p>
      )}
    </div>
  );
}

export function AuditSetup(p: Props) {
  const amountCheck = p.manualAmount ? normalizeAmount(p.manualAmount) : null;
  const selectedInvoice = p.invoices.find((i) => i.id === p.selectedId);
  const blankId = p.manualId.length > 0 && !p.manualId.trim();

  return (
    <div>
      <Section
        index="A"
        title="Unified Full Viewing Key"
        aside={
          <button type="button" onClick={p.onLoadSandbox} className="btn-ghost px-3 py-2 text-[10px]">
            <FlaskConical size={12} /> Load Sample Testnet Audit Bundle
            <span className="text-signal">[TESTNET SANDBOX]</span>
          </button>
        }
      >
        <textarea
          value={p.viewingKey}
          onChange={(e) => p.onViewingKey(e.target.value.replace(/\s+/g, ''))}
          rows={4}
          spellCheck={false}
          autoComplete="off"
          placeholder={`${KEY_PREFIX[p.network]}…`}
          className="field mb-4 resize-none break-all leading-relaxed"
          aria-label="Unified Full Viewing Key"
        />
        <KeyStatus analysis={p.keyAnalysis} empty={!p.viewingKey} network={p.network} />
        <p className="label mt-3">Processed in this browser only. Never stored, never exported.</p>
      </Section>

      <Section index="B" title="Expected Invoice">
        <div className="mb-4 grid grid-cols-2 border border-paper/30" role="tablist">
          {(['saved', 'manual'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={p.mode === m}
              onClick={() => p.onMode(m)}
              className={`px-4 py-3 font-mono text-[11px] uppercase tracking-widest transition-colors first:border-r first:border-paper/30 ${
                p.mode === m ? 'bg-paper text-ink' : 'text-paper/60 hover:text-paper'
              }`}
            >
              {m === 'saved' ? `Saved invoice (${p.invoices.length})` : 'Manual entry'}
            </button>
          ))}
        </div>

        {p.mode === 'saved' ? (
          p.invoices.length === 0 ? (
            <p className="border border-dashed border-paper/30 px-4 py-6 text-center font-mono text-[11px] uppercase tracking-wider text-paper/50">
              No invoices in local history. Create one in tab 01 or use manual entry.
            </p>
          ) : (
            <>
            <select
              value={p.selectedId}
              onChange={(e) => p.onSelect(e.target.value)}
              className="field cursor-pointer appearance-none bg-ink"
              aria-label="Saved invoice"
            >
              <option value="">— Select a saved invoice —</option>
              {p.invoices.map((inv) => (
                <option key={inv.id} value={inv.id} disabled={!inv.memo.trim()}>
                  {inv.amount} ZEC · {inv.memo.trim() ? inv.memo.slice(0, 40) : '(no memo — cannot be audited)'} · {inv.network}
                </option>
              ))}
            </select>
            {selectedInvoice && !selectedInvoice.memo.trim() && (
              <p className="label mt-3 text-signal">This invoice has no memo, so a payment cannot be bound to it.</p>
            )}
            </>
          )
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_200px]">
            <label className="block">
              <span className="label mb-2 block">Invoice ID (expected memo)</span>
              <input
                value={p.manualId}
                onChange={(e) => p.onManualId(e.target.value)}
                spellCheck={false}
                placeholder="INV-2026-0042"
                className={`field ${blankId ? 'border-signal' : ''}`}
              />
            </label>
            <label className="block">
              <span className="label mb-2 block">Amount (ZEC)</span>
              <input
                value={p.manualAmount}
                onChange={(e) => p.onManualAmount(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))}
                inputMode="decimal"
                placeholder="0.00000000"
                className={`field tabular-nums ${amountCheck && !amountCheck.ok ? 'border-signal' : ''}`}
              />
            </label>
            {amountCheck && !amountCheck.ok && <p className="label text-signal sm:col-span-2">{amountCheck.error}</p>}
          </div>
        )}
      </Section>

      <Section
        index="C"
        title="Transaction Proof JSON"
        aside={
          p.txJson && (
            <span className={`flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest ${p.proof.ok ? 'text-paper' : 'text-signal'}`}>
              {p.proof.ok ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
              {p.proof.ok ? 'Schema valid' : 'Schema errors'}
            </span>
          )
        }
      >
        <textarea
          value={p.txJson}
          onChange={(e) => p.onTxJson(e.target.value)}
          rows={10}
          spellCheck={false}
          placeholder={'{\n  "txid": "…64 hex…",\n  "amount": "0.25",\n  "memo_base64url": "…",\n  "block_height": 3100000,\n  "pool": "orchard"\n}'}
          className="field resize-y text-xs leading-relaxed"
          aria-label="Transaction proof JSON"
        />
        {!p.proof.ok && p.txJson && (
          <ul className="mt-3 space-y-1">
            {p.proof.errors.map((e) => (
              <li key={e} className="font-mono text-[11px] uppercase tracking-wider text-signal">— {e}</li>
            ))}
          </ul>
        )}
        {p.proof.ok && (
          <p className="label mt-3">
            Decoded memo: <span className="normal-case tracking-normal text-paper">“{p.proof.proof.memo || '(empty)'}”</span>
          </p>
        )}
      </Section>
    </div>
  );
}
