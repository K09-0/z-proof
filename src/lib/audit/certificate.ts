import type { Network } from '@/lib/zcash/address';
import type { ViewingKeyAnalysis } from '@/lib/zcash/viewingKey';
import type { TxProof } from '@/lib/audit/proof';
import { NOT_VERIFIED, VERIFIED_LOCALLY, type AuditResult, type Expectation } from '@/lib/audit/engine';

export interface Certificate {
  schema: 'z-proof/audit-certificate/v1';
  issued_at: string;
  verdict: AuditResult['verdict'];
  viewing_key: {
    network: Network | null;
    components: string[];
    fingerprint_sha256: string;
    note: string;
  };
  invoice: Expectation;
  transaction: {
    txid: string;
    amount_zec: string;
    memo_utf8: string;
    memo_base64url: string;
    block_height: number;
    pool: TxProof['pool'];
  };
  checks: AuditResult['checks'];
  scope: { verified_locally: string[]; not_verified: string[] };
}

export interface HashedCertificate extends Certificate {
  report_sha256: string;
  report_sha256_note: string;
}

export const DIGEST_NOTE =
  'Unkeyed SHA-256 of the canonical JSON: it identifies this report but does not authenticate it. Anyone can edit the report and recompute it.';

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Deterministic JSON (recursively sorted keys) so the hash can be reproduced by any verifier. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export async function buildCertificate(
  viewingKey: string,
  key: ViewingKeyAnalysis,
  expectation: Expectation,
  proof: TxProof,
  result: AuditResult,
): Promise<HashedCertificate> {
  const cert: Certificate = {
    schema: 'z-proof/audit-certificate/v1',
    issued_at: new Date().toISOString(),
    verdict: result.verdict,
    viewing_key: {
      network: key.network,
      components: key.components.map((c) => c.type),
      // Bound to the txid so certificates for different payments cannot be linked to one wallet.
      fingerprint_sha256: await sha256Hex(`${viewingKey.trim()}\n${proof.txid}`),
      note: 'The viewing key is excluded. The fingerprint is SHA-256(key + "\\n" + txid): reproducible by the key holder, different for every disclosed transaction.',
    },
    invoice: expectation,
    transaction: {
      txid: proof.txid,
      amount_zec: proof.amount,
      memo_utf8: proof.memo,
      memo_base64url: proof.memoBase64Url,
      block_height: proof.blockHeight,
      pool: proof.pool,
    },
    checks: result.checks,
    scope: { verified_locally: VERIFIED_LOCALLY, not_verified: NOT_VERIFIED },
  };
  return { ...cert, report_sha256: await sha256Hex(canonicalJson(cert)), report_sha256_note: DIGEST_NOTE };
}
