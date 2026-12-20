import { analyzeAddress, type AddressAnalysis } from '@/lib/zcash/address';
import { decodeMemo, normalizeAmount, toZatoshi } from '@/lib/zcash/zip321';

export interface DecodedPayment {
  index: number;
  address: string;
  analysis: AddressAnalysis;
  amount?: string;
  zatoshi?: bigint;
  memoRaw?: string;
  memo?: string;
  memoBytes?: number;
  label?: string;
  message?: string;
}

export interface UriDecodeResult {
  payments: DecodedPayment[];
  errors: string[];
}

type Draft = { address?: string; amount?: string; memo?: string; label?: string; message?: string };

const MAX_PAYMENTS = 32;
const MAX_URI_CHARS = 20000;

const KNOWN = new Set(['address', 'amount', 'memo', 'label', 'message']);

function percentDecode(v: string): string | null {
  try {
    return decodeURIComponent(v);
  } catch {
    return null;
  }
}

/** Parses a ZIP 321 payment request, including indexed multi-payment parameters (name.N). */
export function decodeZip321Uri(input: string): UriDecodeResult {
  const uri = input.trim();
  if (uri.length > MAX_URI_CHARS) return { payments: [], errors: [`URI is too long (over ${MAX_URI_CHARS} characters)`] };
  if (!/^zcash:/i.test(uri)) return { payments: [], errors: ['URI must start with "zcash:"'] };

  const body = uri.slice(6);
  const q = body.indexOf('?');
  const pathAddr = q === -1 ? body : body.slice(0, q);
  const query = q === -1 ? '' : body.slice(q + 1);

  const errors: string[] = [];
  const drafts = new Map<number, Draft>();
  const draft = (i: number) => drafts.get(i) ?? drafts.set(i, {}).get(i)!;
  if (pathAddr) draft(0).address = pathAddr;

  for (const pair of query ? query.split('&') : []) {
    const eq = pair.indexOf('=');
    if (eq < 1) {
      errors.push(`Malformed parameter "${pair}"`);
      continue;
    }
    const key = pair.slice(0, eq);
    const value = pair.slice(eq + 1);
    const m = /^([a-z][a-z0-9+-]*)(?:\.([1-9]\d{0,3}))?$/i.exec(key);
    if (!m) {
      errors.push(`Invalid parameter name "${key}"`);
      continue;
    }
    const name = m[1].toLowerCase();
    const index = m[2] ? Number(m[2]) : 0;

    if (!KNOWN.has(name)) {
      if (name.startsWith('req-')) errors.push(`Unsupported required parameter "${name}" — URI must be rejected`);
      continue;
    }
    const d = draft(index);
    if (d[name as keyof Draft] !== undefined) {
      errors.push(`Duplicate parameter "${key}"`);
      continue;
    }
    d[name as keyof Draft] = value;
  }

  const payments: DecodedPayment[] = [];
  const sorted = [...drafts.entries()].sort(([a], [b]) => a - b);
  if (sorted.length > MAX_PAYMENTS) errors.push(`URI declares ${sorted.length} payments; at most ${MAX_PAYMENTS} are decoded`);
  for (const [index, d] of sorted.slice(0, MAX_PAYMENTS)) {
    const tag = index === 0 ? 'Payment' : `Payment .${index}`;
    if (!d.address) {
      errors.push(`${tag}: missing address`);
      continue;
    }
    const analysis = analyzeAddress(d.address);
    if (!analysis.valid) errors.push(`${tag}: address — ${analysis.error ?? 'invalid'}`);
    const p: DecodedPayment = { index, address: d.address, analysis };

    if (d.amount !== undefined) {
      if (/^0+(\.0{1,8})?$/.test(d.amount)) {
        p.amount = '0';
        p.zatoshi = 0n;
      } else {
        const a = normalizeAmount(d.amount);
        if (a.ok) {
          p.amount = a.value;
          p.zatoshi = toZatoshi(a.value);
        } else errors.push(`${tag}: amount — ${a.error}`);
      }
    }

    if (d.memo !== undefined) {
      p.memoRaw = d.memo;
      if (analysis.valid && !analysis.shielded) errors.push(`${tag}: memo is not allowed for a transparent address`);
      const memo = decodeMemo(d.memo);
      if (memo.ok) {
        p.memo = memo.text;
        p.memoBytes = memo.bytes;
      } else errors.push(`${tag}: ${memo.error}`);
    }

    for (const f of ['label', 'message'] as const) {
      if (d[f] === undefined) continue;
      const v = percentDecode(d[f]!);
      if (v === null) errors.push(`${tag}: ${f} has invalid percent-encoding`);
      else p[f] = v;
    }
    payments.push(p);
  }

  if (!payments.length && !errors.length) errors.push('No payment found');
  return { payments, errors };
}
