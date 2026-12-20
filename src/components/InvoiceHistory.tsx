import { useState } from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { SavedInvoice } from '@/hooks/useInvoiceHistory';

interface Props {
  invoices: SavedInvoice[];
  onOpen: (invoice: SavedInvoice) => void;
  onDelete: (id: string) => void;
}

const KIND_LABEL: Record<SavedInvoice['kind'], string> = {
  unified: 'UNIFIED',
  sapling: 'SAPLING',
  p2pkh: 'TRANSPARENT',
  p2sh: 'TRANSPARENT',
  tex: 'TEX',
};

const shorten = (a: string) => (a.length > 28 ? `${a.slice(0, 14)}…${a.slice(-10)}` : a);

const formatDate = (ts: number) =>
  new Date(ts).toLocaleString('en-GB', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });

export function InvoiceHistory({ invoices, onOpen, onDelete }: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <section className="border border-paper/20">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-paper/20 px-6 py-5 sm:px-8">
        <h2 className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-signal">E</span>
          <span className="text-lg font-extrabold uppercase tracking-tight">Local Invoice History</span>
        </h2>
        <span className="label">
          {invoices.length} saved · stored in this browser only
        </span>
      </header>

      {invoices.length === 0 ? (
        <p className="px-6 py-12 text-center font-mono text-xs uppercase tracking-widest text-paper/40 sm:px-8">
          No invoices saved yet. Generate one above and press “Save Invoice to Local History”.
        </p>
      ) : (
        <>
          <div className="hidden grid-cols-[170px_1fr_160px_110px_220px] border-b border-paper/20 px-8 py-2 lg:grid">
            {['Created', 'Recipient', 'Amount', 'Type', ''].map((h) => (
              <span key={h} className="label text-paper/40">{h}</span>
            ))}
          </div>
          <ul>
            {invoices.map((inv) => {
              const transparent = inv.kind === 'p2pkh' || inv.kind === 'p2sh' || inv.kind === 'tex';
              return (
                <li
                  key={inv.id}
                  className="group grid grid-cols-1 gap-3 border-b border-paper/10 px-6 py-4 font-mono text-xs transition-colors last:border-b-0 hover:bg-paper/[0.04] sm:px-8 lg:grid-cols-[170px_1fr_160px_110px_220px] lg:items-center lg:gap-0"
                >
                  <span className="text-paper/60">{formatDate(inv.createdAt)}</span>
                  <span className="min-w-0 truncate pr-4" title={inv.address}>
                    {shorten(inv.address)}
                    {inv.memo && <span className="ml-3 text-paper/40">“{inv.memo.slice(0, 24)}{inv.memo.length > 24 ? '…' : ''}”</span>}
                  </span>
                  <span className="tabular-nums">{inv.amount} ZEC</span>
                  <span className={`text-[10px] tracking-widest ${transparent ? 'text-signal' : 'text-paper/70'}`}>
                    {KIND_LABEL[inv.kind]}
                    {inv.network !== 'mainnet' && <span className="text-signal"> · {inv.network.toUpperCase()}</span>}
                  </span>
                  <div className="flex justify-start gap-0 lg:justify-end">
                    <button type="button" onClick={() => onOpen(inv)} className="btn-ghost px-3 py-2 text-[10px]">
                      <ArrowUpRight size={12} /> Open
                    </button>
                    {confirmId === inv.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(inv.id);
                          setConfirmId(null);
                        }}
                        onBlur={() => setConfirmId(null)}
                        autoFocus
                        className="btn-primary -ml-px px-3 py-2 text-[10px]"
                      >
                        Confirm delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(inv.id)}
                        className="btn -ml-px border-paper/40 px-3 py-2 text-[10px] text-paper enabled:hover:border-signal enabled:hover:bg-signal"
                        aria-label="Delete invoice"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
