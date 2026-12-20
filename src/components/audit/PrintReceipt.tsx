import type { HashedCertificate } from '@/lib/audit/certificate';

export function PrintReceipt({ cert }: { cert: HashedCertificate }) {
  const verified = cert.verdict.startsWith('VERIFIED');
  const rows: [string, string][] = [
    ['Transaction ID', cert.transaction.txid],
    ['Amount', `${cert.transaction.amount_zec} ZEC`],
    ['Memo (UTF-8)', cert.transaction.memo_utf8 || '(empty)'],
    ['Block height', String(cert.transaction.block_height)],
    ['Pool', cert.transaction.pool.toUpperCase()],
    ['Viewing key network', cert.viewing_key.network ?? 'unknown'],
    ['Viewing key components', cert.viewing_key.components.join(' + ')],
    ['Viewing key fingerprint (SHA-256, bound to txid)', cert.viewing_key.fingerprint_sha256],
  ];

  return (
    <div className="hidden bg-white p-10 font-sans text-black print:block">
      <header className="flex items-end justify-between border-b-2 border-black pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em]">Z-PROOF · Selective Disclosure Audit</p>
          <h1 className="mt-1 text-3xl font-extrabold uppercase tracking-tight">Reconciliation Receipt</h1>
        </div>
        <p className="text-right font-mono text-[10px] uppercase">
          Issued
          <br />
          {new Date(cert.issued_at).toUTCString()}
        </p>
      </header>

      <section className={`mt-6 border-2 px-5 py-4 ${verified ? 'border-black' : 'border-[#FF0022] text-[#FF0022]'}`}>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em]">Verdict</p>
        <p className="text-2xl font-extrabold uppercase">{cert.verdict}</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-widest">Invoice</h2>
        <table className="w-full border border-black font-mono text-[11px]">
          <tbody>
            <tr className="border-b border-black"><td className="w-1/3 px-3 py-1.5">Source</td><td className="px-3 py-1.5">{cert.invoice.source}</td></tr>
            <tr className="border-b border-black"><td className="px-3 py-1.5">Invoice ID</td><td className="px-3 py-1.5">{cert.invoice.invoiceId || '(empty)'}</td></tr>
            <tr className={cert.invoice.address ? 'border-b border-black' : ''}><td className="px-3 py-1.5">Amount</td><td className="px-3 py-1.5">{cert.invoice.amount} ZEC</td></tr>
            {cert.invoice.address && <tr><td className="px-3 py-1.5">Address</td><td className="break-all px-3 py-1.5">{cert.invoice.address}</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-widest">Disclosed transaction</h2>
        <table className="w-full border border-black font-mono text-[11px]">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-b border-black last:border-b-0">
                <td className="w-1/3 px-3 py-1.5">{k}</td>
                <td className="break-all px-3 py-1.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-widest">Comparison</h2>
        <table className="w-full border border-black font-mono text-[11px]">
          <thead>
            <tr className="border-b border-black text-left">
              <th className="px-3 py-1.5">Check</th><th className="px-3 py-1.5">Expected</th><th className="px-3 py-1.5">Observed</th><th className="px-3 py-1.5">Result</th>
            </tr>
          </thead>
          <tbody>
            {cert.checks.map((c) => (
              <tr key={c.field} className="border-b border-black last:border-b-0">
                <td className="px-3 py-1.5">{c.field}</td>
                <td className="break-all px-3 py-1.5">{c.expected}</td>
                <td className="break-all px-3 py-1.5">{c.observed}</td>
                <td className={`px-3 py-1.5 font-semibold ${c.pass ? '' : 'text-[#FF0022]'}`}>{c.pass ? 'PASS' : 'FAIL'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-6 font-mono text-[10px] leading-relaxed">
        <div>
          <h2 className="mb-1 font-semibold uppercase tracking-widest">Checked locally</h2>
          {cert.scope.verified_locally.map((s) => <p key={s}>+ {s}</p>)}
        </div>
        <div>
          <h2 className="mb-1 font-semibold uppercase tracking-widest">Not checked</h2>
          {cert.scope.not_verified.map((s) => <p key={s}>− {s}</p>)}
        </div>
      </section>

      <p className="mt-6 border-t border-black pt-3 font-mono text-[10px]">
        Only the transaction above is disclosed. Wallet balance, other transactions and the viewing key are not part of this
        document. Report SHA-256 (canonical JSON): <span className="break-all font-semibold">{cert.report_sha256}</span>.{' '}
        {cert.report_sha256_note}
      </p>
    </div>
  );
}
