import { useEffect, useMemo, useState } from 'react';
import { AuditReport } from '@/components/audit/AuditReport';
import { AuditSetup, type InvoiceMode } from '@/components/audit/AuditSetup';
import { PrintReceipt } from '@/components/audit/PrintReceipt';
import type { SavedInvoice } from '@/hooks/useInvoiceHistory';
import type { Network } from '@/lib/zcash/address';
import { buildCertificate, type HashedCertificate } from '@/lib/audit/certificate';
import { runAudit, type Expectation } from '@/lib/audit/engine';
import { parseTxProof } from '@/lib/audit/proof';
import { SANDBOX_BUNDLE } from '@/lib/audit/sandbox';
import { analyzeViewingKey } from '@/lib/zcash/viewingKey';
import { normalizeAmount } from '@/lib/zcash/zip321';

interface Props {
  invoices: SavedInvoice[];
  network: Network;
  onNetwork: (n: Network) => void;
}

export function AuditorView({ invoices, network, onNetwork }: Props) {
  const [viewingKey, setViewingKey] = useState('');
  const [mode, setMode] = useState<InvoiceMode>(invoices.length ? 'saved' : 'manual');
  const [selectedId, setSelectedId] = useState('');
  const [manualId, setManualId] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [txJson, setTxJson] = useState('');
  const [certificate, setCertificate] = useState<HashedCertificate | null>(null);

  const keyAnalysis = useMemo(() => analyzeViewingKey(viewingKey), [viewingKey]);
  const proof = useMemo(() => parseTxProof(txJson), [txJson]);

  const expectation = useMemo<Expectation | null>(() => {
    if (mode === 'saved') {
      const inv = invoices.find((i) => i.id === selectedId);
      return inv && inv.memo.trim() ? { source: 'saved', invoiceId: inv.memo, amount: inv.amount, network: inv.network, address: inv.address, uri: inv.uri } : null;
    }
    const amount = normalizeAmount(manualAmount);
    return amount.ok && manualId.trim() ? { source: 'manual', invoiceId: manualId, amount: amount.value } : null;
  }, [mode, invoices, selectedId, manualId, manualAmount]);

  const result = useMemo(
    () => (keyAnalysis.valid && expectation && proof.ok ? runAudit(expectation, proof.proof, keyAnalysis) : null),
    [keyAnalysis, expectation, proof],
  );

  const blockers = [
    !keyAnalysis.valid && 'A structurally valid Unified Full Viewing Key',
    !expectation && (mode === 'saved' ? 'A saved invoice that carries a memo (Invoice ID)' : 'A non-empty expected Invoice ID and a valid amount'),
    !proof.ok && 'A valid Transaction Proof JSON',
  ].filter((b): b is string => Boolean(b));

  useEffect(() => {
    if (!result || !expectation || !proof.ok) {
      setCertificate(null);
      return;
    }
    let cancelled = false;
    buildCertificate(viewingKey, keyAnalysis, expectation, proof.proof, result)
      .then((c) => !cancelled && setCertificate(c))
      .catch(() => !cancelled && setCertificate(null));
    return () => {
      cancelled = true;
    };
  }, [viewingKey, keyAnalysis, expectation, proof, result]);

  const loadSandbox = () => {
    setViewingKey(SANDBOX_BUNDLE.viewingKey);
    setMode('manual');
    setManualId(SANDBOX_BUNDLE.invoiceId);
    setManualAmount(SANDBOX_BUNDLE.amount);
    setTxJson(SANDBOX_BUNDLE.txJson);
    onNetwork('testnet');
  };

  return (
    <>
      <div className="print:hidden">
        <div className="border-x border-b border-paper/20 px-6 py-10 sm:px-8 lg:py-14">
          <p className="label mb-4 text-signal">02 / Viewing Key Auditor</p>
          <h2 className="max-w-3xl text-4xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Prove one payment.
            <br />
            Keep the rest dark.
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-paper/70">
            Reconcile a shielded transaction export against an invoice. The viewing key is decoded and verified here, the
            memo is decoded, and the result is a hashed certificate that discloses that single transaction only.
          </p>
        </div>

        <main className="grid grid-cols-1 border-x border-b border-paper/20 lg:grid-cols-12">
          <div className="min-w-0 border-b border-paper/20 lg:col-span-6 lg:border-b-0 lg:border-r">
            <AuditSetup
              network={network}
              viewingKey={viewingKey}
              keyAnalysis={keyAnalysis}
              onViewingKey={setViewingKey}
              onLoadSandbox={loadSandbox}
              invoices={invoices}
              mode={mode}
              onMode={setMode}
              selectedId={selectedId}
              onSelect={setSelectedId}
              manualId={manualId}
              onManualId={setManualId}
              manualAmount={manualAmount}
              onManualAmount={setManualAmount}
              txJson={txJson}
              onTxJson={setTxJson}
              proof={proof}
            />
          </div>
          <div className="min-w-0 lg:col-span-6">
            <AuditReport result={result} blockers={blockers} certificate={certificate} />
          </div>
        </main>
      </div>
      {certificate && <PrintReceipt cert={certificate} />}
    </>
  );
}
