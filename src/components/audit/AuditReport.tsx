import { useEffect, useState } from 'react';
import { Check, Download, EyeOff, FileCheck2, Printer, ShieldAlert, X } from 'lucide-react';
import type { AuditResult } from '@/lib/audit/engine';
import { NOT_VERIFIED, VERIFIED_LOCALLY } from '@/lib/audit/engine';
import type { HashedCertificate } from '@/lib/audit/certificate';

interface Props {
  result: AuditResult | null;
  blockers: string[];
  certificate: HashedCertificate | null;
}

function PrivacyGuarantee({ cert }: { cert: HashedCertificate }) {
  const disclosed = [
    ['TXID', `${cert.transaction.txid.slice(0, 12)}…${cert.transaction.txid.slice(-8)}`],
    ['Amount', `${cert.transaction.amount_zec} ZEC`],
    ['Memo', cert.transaction.memo_utf8 || '(empty)'],
    ['Block', cert.transaction.block_height.toLocaleString('en-US')],
    ['Pool', cert.transaction.pool.toUpperCase()],
  ];
  const hidden = ['Wallet balance', 'All other transactions', 'Counterparties & addresses', 'The viewing key itself', 'Spending authority'];

  return (
    <div className="border-t border-paper/20">
      <div className="flex items-center gap-3 px-6 py-4 sm:px-8">
        <EyeOff size={14} className="text-signal" />
        <h4 className="text-sm font-semibold uppercase tracking-[0.12em]">Privacy Guarantee</h4>
      </div>
      <div className="grid grid-cols-1 border-t border-paper/20 sm:grid-cols-2">
        <div className="border-b border-paper/20 px-6 py-4 sm:border-b-0 sm:border-r sm:px-8">
          <p className="label mb-3">Disclosed — 1 transaction</p>
          <dl className="space-y-1.5 font-mono text-[11px]">
            {disclosed.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-paper/50">{k}</dt>
                <dd className="truncate text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="px-6 py-4 sm:px-8">
          <p className="label mb-3">Stays hidden</p>
          <ul className="space-y-1.5 font-mono text-[11px]">
            {hidden.map((h) => (
              <li key={h} className="flex items-center gap-2 text-paper/80">
                <span className="inline-block h-2 w-6 bg-paper/80" aria-hidden /> {h}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="flex gap-2 border-t border-signal/60 px-6 py-3 font-mono text-[10px] uppercase leading-relaxed tracking-wider text-signal sm:px-8">
        <ShieldAlert size={13} className="mt-0.5 shrink-0" />
        A full viewing key reveals the whole account history to whoever holds it. Share this certificate, never the key —
        the export contains only a fingerprint tied to this one transaction, so separate certificates cannot be linked
        to the same wallet.
      </p>
    </div>
  );
}

export function AuditReport({ result, blockers, certificate }: Props) {
  const [exported, setExported] = useState(false);

  useEffect(() => {
    if (!exported) return;
    const t = setTimeout(() => setExported(false), 1800);
    return () => clearTimeout(t);
  }, [exported]);

  const exportJson = () => {
    if (!certificate) return;
    const blob = new Blob([JSON.stringify(certificate, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zproof-audit-${certificate.transaction.txid.slice(0, 12)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
  };

  const verified = result?.verdict.startsWith('VERIFIED');

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-paper/20 px-6 py-4 sm:px-8">
        <h3 className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-signal">D</span>
          <span className="text-sm font-semibold uppercase tracking-[0.12em]">Verification Engine</span>
        </h3>
        <span className={`font-mono text-[10px] uppercase tracking-widest ${result ? 'text-paper' : 'text-paper/40'}`}>
          {result ? '● Evaluated' : '○ Waiting for input'}
        </span>
      </div>

      {!result ? (
        <div className="px-6 py-10 sm:px-8">
          <p className="label mb-4">Required before verdict</p>
          <ul className="space-y-2">
            {blockers.map((b) => (
              <li key={b} className="flex items-start gap-3 font-mono text-xs text-paper/60">
                <span className="mt-1.5 inline-block h-px w-4 shrink-0 bg-paper/40" /> {b}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div
            key={result.verdict}
            className={`animate-enter border-b px-6 py-8 sm:px-8 ${verified ? 'border-paper bg-paper text-ink' : 'border-signal bg-signal text-paper'}`}
          >
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">Verdict</p>
            <p className="flex items-start gap-3 text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-3xl">
              {verified ? <FileCheck2 size={28} className="mt-0.5 shrink-0" /> : <X size={28} className="mt-0.5 shrink-0" />}
              {result.verdict}
            </p>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-wider opacity-70">
              {result.checks.filter((c) => c.pass).length} / {result.checks.length} checks passed
            </p>
          </div>

          <ul className="font-mono text-[11px] sm:hidden">
            {result.checks.map((c) => (
              <li key={c.field} className="border-b border-paper/10 px-6 py-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="uppercase tracking-wider text-paper/70">{c.field}</span>
                  <span className={`inline-flex shrink-0 items-center gap-1 px-2 py-0.5 font-semibold ${c.pass ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
                    {c.pass ? <Check size={11} strokeWidth={3} /> : <X size={11} strokeWidth={3} />}
                    {c.pass ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                <p className="break-all"><span className="text-paper/40">EXPECTED </span>{c.expected}</p>
                <p className={`break-all ${c.pass ? '' : 'text-signal'}`}><span className="text-paper/40">OBSERVED </span>{c.observed}</p>
              </li>
            ))}
          </ul>

          <div className="hidden sm:block">
            <table className="w-full table-fixed font-mono text-[11px]">
              <thead>
                <tr className="border-b border-paper/20 text-left uppercase tracking-widest text-paper/40">
                  <th className="px-6 py-2 font-normal sm:pl-8">Check</th>
                  <th className="px-3 py-2 font-normal">Expected</th>
                  <th className="px-3 py-2 font-normal">Observed</th>
                  <th className="px-6 py-2 text-right font-normal sm:pr-8">Result</th>
                </tr>
              </thead>
              <tbody>
                {result.checks.map((c) => (
                  <tr key={c.field} className="border-b border-paper/10 align-top transition-colors hover:bg-paper/[0.04]">
                    <td className="break-words px-6 py-3 uppercase tracking-wider text-paper/70 sm:pl-8">{c.field}</td>
                    <td className="break-all px-3 py-3">{c.expected}</td>
                    <td className={`break-all px-3 py-3 ${c.pass ? '' : 'text-signal'}`}>{c.observed}</td>
                    <td className="px-6 py-3 text-right sm:pr-8">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 font-semibold ${c.pass ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
                        {c.pass ? <Check size={11} strokeWidth={3} /> : <X size={11} strokeWidth={3} />}
                        {c.pass ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {certificate && <PrivacyGuarantee cert={certificate} />}

          <details className="group border-t border-paper/20">
            <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 font-mono text-[11px] uppercase tracking-widest text-paper/60 transition-colors hover:text-paper sm:px-8">
              Scope of verification
              <span className="transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="grid grid-cols-1 gap-4 px-6 pb-6 font-mono text-[11px] leading-relaxed sm:px-8">
              <div>
                <p className="label mb-2">Checked in this browser</p>
                {VERIFIED_LOCALLY.map((s) => <p key={s} className="text-paper/80">+ {s}</p>)}
              </div>
              <div>
                <p className="label mb-2 text-signal">Not checked (requires chain data)</p>
                {NOT_VERIFIED.map((s) => <p key={s} className="text-paper/60">− {s}</p>)}
              </div>
            </div>
          </details>

          {certificate && (
            <p className="border-t border-paper/20 px-6 py-3 font-mono text-[10px] uppercase tracking-wider text-paper/50 sm:px-8">
              Report SHA-256 · checksum, not a signature
              <span className="block break-all normal-case tracking-normal text-paper">{certificate.report_sha256}</span>
              <span className="mt-1 block normal-case tracking-normal">{certificate.report_sha256_note}</span>
            </p>
          )}
        </>
      )}

      <div className="mt-auto grid grid-cols-1 border-t border-paper/20 sm:grid-cols-2">
        <button type="button" onClick={exportJson} disabled={!certificate} className="btn-primary border-0 py-4">
          {exported ? <Check size={14} /> : <Download size={14} />}
          {exported ? 'Exported' : 'Export Audit Certificate (JSON)'}
        </button>
        <button type="button" onClick={() => window.print()} disabled={!certificate} className="btn-ghost border-0 border-t border-paper/20 py-4 sm:border-l sm:border-t-0">
          <Printer size={14} /> Print / Save PDF Receipt
        </button>
      </div>
    </div>
  );
}
