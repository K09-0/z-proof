import { useMemo, useState } from 'react';
import { Check, ChevronDown, RotateCcw, ScanSearch, X } from 'lucide-react';
import { decodeZip321Uri } from '@/lib/zcash/zip321Decode';

const KIND_LABEL: Record<string, string> = {
  unified: 'Unified',
  sapling: 'Sapling',
  p2pkh: 'Transparent P2PKH',
  p2sh: 'Transparent P2SH',
  tex: 'TEX',
};

interface Props {
  generatedUri: string | null;
  formMemo: string;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 border-b border-paper/10 px-6 py-3 last:border-b-0 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4 sm:px-8">
      <dt className="label pt-0.5">{label}</dt>
      <dd className="min-w-0 break-all font-mono text-xs leading-relaxed">{children}</dd>
    </div>
  );
}

export function UriVerifier({ generatedUri, formMemo }: Props) {
  const [custom, setCustom] = useState<string | null>(null);
  const input = custom ?? generatedUri ?? '';
  const result = useMemo(() => (input.trim() ? decodeZip321Uri(input) : null), [input]);
  const isGenerated = custom === null && generatedUri !== null;
  const valid = result !== null && result.errors.length === 0;
  const roundTrip =
    valid && isGenerated && result.payments.length === 1 && (result.payments[0].memo ?? '') === formMemo;

  return (
    <details className="group border-x border-b border-paper/20">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-paper/[0.04] sm:px-8">
        <span className="flex min-w-0 items-baseline gap-3">
          <span className="font-mono text-xs text-signal">V</span>
          <span className="text-sm font-semibold uppercase tracking-[0.12em]">Verify ZIP-321 URI</span>
          <span className="label hidden md:inline">Decode a payment link back into its fields</span>
        </span>
        <ChevronDown size={16} className="shrink-0 transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="border-t border-paper/20">
        <div className="px-6 py-6 sm:px-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="label">ZIP-321 URI {isGenerated ? '· mirrored from generator' : custom !== null ? '· custom input' : ''}</span>
            {custom !== null && (
              <button type="button" onClick={() => setCustom(null)} disabled={!generatedUri} className="btn-ghost px-3 py-1.5 text-[10px]">
                <RotateCcw size={11} /> Use generated URI
              </button>
            )}
          </div>
          <textarea
            value={input}
            onChange={(e) => setCustom(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder="zcash:u1…?amount=…&memo=…  (generate an invoice above or paste any ZIP-321 URI)"
            className="field resize-y break-all text-xs leading-relaxed"
            aria-label="ZIP-321 URI to verify"
          />
        </div>

        {result && (
          <div className="animate-enter border-t border-paper/20">
            <div className={`flex flex-wrap items-center gap-3 px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider sm:px-8 ${valid ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
              {valid ? <ScanSearch size={15} /> : <X size={15} strokeWidth={2.5} />}
              {valid ? `Valid ZIP-321 · ${result.payments.length} payment${result.payments.length > 1 ? 's' : ''}` : 'Invalid ZIP-321 URI'}
              {roundTrip && (
                <span className="ml-auto flex items-center gap-1 border border-ink px-2 py-0.5 text-[10px]">
                  <Check size={11} strokeWidth={3} /> Round-trip: memo matches form input
                </span>
              )}
            </div>

            {result.errors.length > 0 && (
              <ul className="space-y-1 border-b border-paper/20 px-6 py-3 sm:px-8">
                {result.errors.map((e) => (
                  <li key={e} className="font-mono text-[11px] uppercase tracking-wider text-signal">— {e}</li>
                ))}
              </ul>
            )}

            {result.payments.map((p) => (
              <dl key={p.index} className="border-b border-paper/20 last:border-b-0">
                {result.payments.length > 1 && (
                  <p className="label px-6 pt-4 text-signal sm:px-8">Payment {p.index === 0 ? '(unindexed)' : `.${p.index}`}</p>
                )}
                <Row label="Address">
                  <span>{p.address}</span>
                  <span className={`mt-1 block text-[10px] uppercase tracking-widest ${p.analysis.valid ? (p.analysis.shielded ? 'text-paper/60' : 'text-signal') : 'text-signal'}`}>
                    {p.analysis.kind ? KIND_LABEL[p.analysis.kind] : 'Unknown'} · {p.analysis.network ?? '—'} ·{' '}
                    {p.analysis.valid ? 'checksum verified' : p.analysis.error}
                  </span>
                </Row>
                <Row label="Amount">
                  {p.amount !== undefined ? (
                    <>
                      {p.amount} ZEC <span className="text-paper/50">= {p.zatoshi?.toLocaleString('en-US')} zatoshi</span>
                    </>
                  ) : (
                    <span className="text-paper/50">not specified (payer chooses)</span>
                  )}
                </Row>
                <Row label="Memo · Base64URL">
                  {p.memoRaw !== undefined ? <span className="text-paper/70">{p.memoRaw || '(empty)'}</span> : <span className="text-paper/50">none</span>}
                </Row>
                {p.memoRaw !== undefined && (
                  <Row label="Decoded Memo · UTF-8">
                    {p.memo !== undefined ? (
                      <>
                        <span className="whitespace-pre-wrap break-words">“{p.memo}”</span>
                        <span className="mt-1 block text-[10px] uppercase tracking-widest text-paper/50">{p.memoBytes} bytes</span>
                      </>
                    ) : (
                      <span className="text-signal">could not decode</span>
                    )}
                  </Row>
                )}
                {p.label !== undefined && <Row label="Label">{p.label}</Row>}
                {p.message !== undefined && <Row label="Message">{p.message}</Row>}
              </dl>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
