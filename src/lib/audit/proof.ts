import { decodeMemo, normalizeAmount } from '@/lib/zcash/zip321';

export type Pool = 'orchard' | 'sapling' | 'transparent';

export interface TxProof {
  txid: string;
  amount: string;
  memoBase64Url: string;
  memo: string;
  blockHeight: number;
  pool: Pool;
}

export type ProofResult = { ok: true; proof: TxProof } | { ok: false; errors: string[] };

const POOLS: Pool[] = ['orchard', 'sapling', 'transparent'];

export function parseTxProof(json: string): ProofResult {
  if (!json.trim()) return { ok: false, errors: ['Paste the Transaction Proof JSON'] };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return { ok: false, errors: [`Invalid JSON: ${(e as Error).message}`] };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errors: ['Root must be a JSON object'] };
  const o = raw as Record<string, unknown>;
  const errors: string[] = [];

  const txid = typeof o.txid === 'string' ? o.txid.trim().toLowerCase() : '';
  if (!/^[0-9a-f]{64}$/.test(txid)) errors.push('txid must be 64 hex characters');

  let amount = '';
  if (typeof o.amount === 'string' || typeof o.amount === 'number') {
    const n = normalizeAmount(String(o.amount));
    if (n.ok) amount = n.value;
    else errors.push(`amount: ${n.error}`);
  } else errors.push('amount is required (ZEC, string or number)');

  const memoB64 = typeof o.memo_base64url === 'string' ? o.memo_base64url.trim() : null;
  let memo = '';
  if (memoB64 === null) errors.push('memo_base64url is required (use "" for no memo)');
  else {
    const m = decodeMemo(memoB64);
    if (m.ok) memo = m.text;
    else errors.push(m.error.replace(/^memo /, 'memo_base64url '));
  }

  const blockHeight = typeof o.block_height === 'number' ? o.block_height : NaN;
  if (!Number.isInteger(blockHeight) || blockHeight < 1) errors.push('block_height must be a positive integer');

  const pool = typeof o.pool === 'string' ? (o.pool.toLowerCase() as Pool) : null;
  if (!pool || !POOLS.includes(pool)) errors.push('pool must be "orchard", "sapling" or "transparent"');

  if (errors.length || !pool) return { ok: false, errors };
  return { ok: true, proof: { txid, amount, memoBase64Url: memoB64 ?? '', memo, blockHeight, pool } };
}
