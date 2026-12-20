import type { Network } from '@/lib/zcash/address';
import type { ViewingKeyAnalysis } from '@/lib/zcash/viewingKey';
import { toZatoshi } from '@/lib/zcash/zip321';
import type { TxProof } from '@/lib/audit/proof';

export interface Expectation {
  source: 'saved' | 'manual';
  invoiceId: string;
  amount: string;
  network?: Network;
  address?: string;
  uri?: string;
}

export interface Check {
  field: string;
  expected: string;
  observed: string;
  pass: boolean;
}

export type Verdict = 'VERIFIED — SELECTIVE DISCLOSURE MATCH' | 'MISMATCH DETECTED';

export interface AuditResult {
  verdict: Verdict;
  checks: Check[];
}

const fmtZec = (v: string) => `${v} ZEC (${toZatoshi(v).toLocaleString('en-US')} zat)`;

export function runAudit(expect: Expectation, proof: TxProof, key: ViewingKeyAnalysis): AuditResult {
  const keyPools = key.components.map((c) => c.type).filter((t) => t === 'orchard' || t === 'sapling');
  const shielded = proof.pool === 'orchard' || proof.pool === 'sapling';

  const boundInvoiceId = expect.invoiceId.trim().length > 0;

  const checks: Check[] = [
    {
      field: 'Memo = Invoice ID',
      expected: boundInvoiceId ? expect.invoiceId : '(no invoice ID — cannot bind)',
      observed: boundInvoiceId ? proof.memo || '(empty)' : 'nothing to compare against',
      pass: boundInvoiceId && proof.memo === expect.invoiceId,
    },
    {
      field: 'Amount',
      expected: fmtZec(expect.amount),
      observed: fmtZec(proof.amount),
      pass: toZatoshi(proof.amount) === toZatoshi(expect.amount),
    },
    {
      field: 'Shielded pool',
      expected: 'orchard | sapling',
      observed: proof.pool,
      pass: shielded,
    },
    {
      field: 'Key covers pool',
      expected: proof.pool,
      observed: keyPools.join(' + ') || 'none',
      pass: shielded && keyPools.includes(proof.pool as 'orchard' | 'sapling'),
    },
  ];

  if (expect.network) {
    checks.push({
      field: 'Network (key vs invoice)',
      expected: expect.network,
      observed: key.network ?? 'unknown',
      pass: key.network === expect.network,
    });
  }

  return {
    verdict: checks.every((c) => c.pass) ? 'VERIFIED — SELECTIVE DISCLOSURE MATCH' : 'MISMATCH DETECTED',
    checks,
  };
}

export const VERIFIED_LOCALLY = [
  'Viewing key encoding: Bech32m checksum, F4Jumble, ZIP 316 component layout',
  'Memo decoded from Base64URL as strict UTF-8 (ZIP 302 padding removed)',
  'Memo, amount (to the zatoshi) and pool compared against the invoice',
  'Viewing key contains a component for the reported pool',
];

export const NOT_VERIFIED = [
  'That the transaction exists on-chain at the reported block height',
  'That this viewing key actually decrypts the transaction (trial decryption against chain data)',
  'That the invoice address was derived from this viewing key',
];
