import { FlaskConical } from 'lucide-react';
import { AddressStatus } from '@/components/AddressStatus';
import type { AddressAnalysis, Network } from '@/lib/zcash/address';
import { MAX_MEMO_BYTES, normalizeAmount, toZatoshi, utf8Bytes } from '@/lib/zcash/zip321';

interface Props {
  address: string;
  amount: string;
  memo: string;
  analysis: AddressAnalysis;
  network: Network;
  onAddress: (v: string) => void;
  onAmount: (v: string) => void;
  onMemo: (v: string) => void;
  onInsertDemo: () => void;
}

function Section({ index, title, children, aside }: { index: string; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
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

const PLACEHOLDER: Record<Network, string> = {
  mainnet: 'u1… / zs1… / t1… / t3…',
  testnet: 'utest1… / ztestsapling1… / tm… / t2…',
  regtest: 'uregtest1… / zregtestsapling1…',
};

export function InvoiceForm({ address, amount, memo, analysis, network, onAddress, onAmount, onMemo, onInsertDemo }: Props) {
  const memoBytes = utf8Bytes(memo).length;
  const memoOver = memoBytes > MAX_MEMO_BYTES;
  const amountCheck = amount ? normalizeAmount(amount) : null;
  const memoBlocked = memoBytes > 0 && analysis.valid && !analysis.shielded;

  return (
    <div>
      <Section
        index="A"
        title="Recipient Zcash Address"
        aside={
          <button type="button" onClick={onInsertDemo} className="btn-ghost px-3 py-2 text-[10px]">
            <FlaskConical size={12} /> Insert Demo Unified Address (Testnet)
          </button>
        }
      >
        <textarea
          value={address}
          onChange={(e) => onAddress(e.target.value.replace(/\s+/g, ''))}
          rows={3}
          spellCheck={false}
          autoComplete="off"
          placeholder={PLACEHOLDER[network]}
          className="field mb-4 resize-none break-all leading-relaxed"
          aria-label="Recipient Zcash address"
        />
        <AddressStatus analysis={analysis} empty={!address} network={network} />
      </Section>

      <Section index="B" title="Amount (ZEC)">
        <div className="flex border border-paper/30 transition-colors focus-within:border-paper hover:border-paper/60">
          <input
            value={amount}
            onChange={(e) => onAmount(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))}
            inputMode="decimal"
            placeholder="0.00000000"
            className="w-full bg-transparent px-4 py-3 font-mono text-2xl tabular-nums text-paper placeholder:text-paper/20 focus:outline-none"
            aria-label="Amount in ZEC"
          />
          <span className="flex items-center border-l border-paper/30 px-4 font-mono text-sm text-paper/60">ZEC</span>
        </div>
        <p className={`label mt-2 ${amountCheck && !amountCheck.ok ? 'text-signal' : ''}`}>
          {amountCheck
            ? amountCheck.ok
              ? `URI value: ${amountCheck.value} — ${toZatoshi(amountCheck.value).toLocaleString('en-US')} zatoshi`
              : amountCheck.error
            : 'Up to 8 decimals · 1 ZEC = 100,000,000 zatoshi'}
        </p>
      </Section>

      <Section
        index="C"
        title="Invoice ID / Encrypted Memo"
        aside={
          <span className={`font-mono text-xs tabular-nums ${memoOver ? 'text-signal' : 'text-paper/60'}`}>
            {memoBytes} / {MAX_MEMO_BYTES} BYTES UTF-8
          </span>
        }
      >
        <textarea
          value={memo}
          onChange={(e) => onMemo(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder="INV-2026-0042 · Consulting, December"
          className={`field resize-y ${memoOver ? 'border-signal hover:border-signal focus:border-signal' : ''}`}
          aria-label="Invoice memo"
        />
        <div className="mt-2 h-px w-full bg-paper/15">
          <div
            className={`h-px transition-[width] duration-200 ${memoOver ? 'bg-signal' : 'bg-paper'}`}
            style={{ width: `${Math.min(100, (memoBytes / MAX_MEMO_BYTES) * 100)}%` }}
          />
        </div>
        <p className={`label mt-2 ${memoBlocked || memoOver ? 'text-signal' : ''}`}>
          {memoBlocked
            ? 'Transparent recipients cannot receive memos — clear the memo or use a shielded address'
            : memoOver
              ? `Over limit by ${memoBytes - MAX_MEMO_BYTES} bytes`
              : 'Encrypted on-chain to the recipient only. Encoded as Base64URL in the URI.'}
        </p>
      </Section>
    </div>
  );
}
