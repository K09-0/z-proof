import { useEffect, useMemo, useState } from 'react';
import { buildCertificate, type HashedCertificate } from '@/lib/audit/certificate';
import { runAudit, type AuditResult, type Expectation } from '@/lib/audit/engine';
import { parseTxProof, type ProofResult } from '@/lib/audit/proof';
import { SANDBOX_BUNDLE } from '@/lib/audit/sandbox';
import { analyzeAddress, DEMO_TESTNET_UA, type AddressAnalysis } from '@/lib/zcash/address';
import { analyzeViewingKey, type ViewingKeyAnalysis } from '@/lib/zcash/viewingKey';
import { buildZip321Uri, toZatoshi, utf8Bytes, type BuildResult } from '@/lib/zcash/zip321';
import { decodeZip321Uri, type UriDecodeResult } from '@/lib/zcash/zip321Decode';

export const LIVE_URL = 'https://k09-0.github.io/z-proof/';
export const REPO_URL = 'https://github.com/K09-0/z-proof';

export function middle(text: string, head = 18, tail = 10): string {
  return text.length <= head + tail + 1 ? text : `${text.slice(0, head)}…${text.slice(-tail)}`;
}

export interface DemoData {
  address: string;
  analysis: AddressAnalysis;
  memo: string;
  memoBytes: number;
  zatoshi: bigint;
  invoice: BuildResult;
  decoded: UriDecodeResult | null;
  viewingKey: string;
  key: ViewingKeyAnalysis;
  proof: ProofResult;
  expectation: Expectation | null;
  audit: AuditResult | null;
}

// The presentation runs the same code paths as the app on the sandbox bundle, so every value on screen is computed.
function computeDemo(): DemoData {
  const address = DEMO_TESTNET_UA;
  const analysis = analyzeAddress(address);
  const memo = SANDBOX_BUNDLE.invoiceId;
  const invoice = buildZip321Uri(address, analysis, SANDBOX_BUNDLE.amount, memo);
  const decoded = invoice.ok ? decodeZip321Uri(invoice.uri) : null;
  const key = analyzeViewingKey(SANDBOX_BUNDLE.viewingKey);
  const proof = parseTxProof(SANDBOX_BUNDLE.txJson);
  const expectation: Expectation | null = invoice.ok
    ? { source: 'saved', invoiceId: memo, amount: invoice.parts.amount, network: analysis.network ?? undefined, address, uri: invoice.uri }
    : null;
  const audit = expectation && key.valid && proof.ok ? runAudit(expectation, proof.proof, key) : null;
  return {
    address,
    analysis,
    memo,
    memoBytes: utf8Bytes(memo).length,
    zatoshi: toZatoshi(SANDBOX_BUNDLE.amount),
    invoice,
    decoded,
    viewingKey: SANDBOX_BUNDLE.viewingKey,
    key,
    proof,
    expectation,
    audit,
  };
}

export function useDemoData() {
  const demo = useMemo(computeDemo, []);
  const [certificate, setCertificate] = useState<HashedCertificate | null>(null);
  const [certError, setCertError] = useState(false);

  useEffect(() => {
    const { expectation, proof, audit, key, viewingKey } = demo;
    if (!expectation || !proof.ok || !audit) return;
    let cancelled = false;
    buildCertificate(viewingKey, key, expectation, proof.proof, audit)
      .then((c) => {
        if (!cancelled) setCertificate(c);
      })
      .catch(() => {
        if (!cancelled) setCertError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [demo]);

  return { demo, certificate, certError };
}
