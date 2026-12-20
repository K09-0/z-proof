import type { AddressAnalysis } from '@/lib/zcash/address';

export const MAX_MEMO_BYTES = 512;
const MAX_ZEC = 21_000_000;

export function utf8Bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeBase64Url(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(input) || input.length % 4 === 1) return null;
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  try {
    return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

export type MemoDecoded = { ok: true; text: string; bytes: number } | { ok: false; error: string };

/** Decodes a Base64URL memo per ZIP 302: strict UTF-8, trailing zero padding removed. */
export function decodeMemo(b64: string): MemoDecoded {
  const bytes = decodeBase64Url(b64);
  if (!bytes) return { ok: false, error: 'memo is not valid Base64URL' };
  if (bytes.length > MAX_MEMO_BYTES) return { ok: false, error: `memo exceeds ${MAX_MEMO_BYTES} bytes` };
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) end--;
  const trimmed = bytes.subarray(0, end);
  if (trimmed.length === 1 && trimmed[0] === 0xf6) return { ok: true, text: '', bytes: 0 };
  if (trimmed.length > 0 && trimmed[0] >= 0xf5) {
    return { ok: false, error: 'memo is a non-text ZIP 302 memo (first byte ≥ 0xF5)' };
  }
  try {
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(trimmed), bytes: trimmed.length };
  } catch {
    return { ok: false, error: 'memo bytes are not valid UTF-8' };
  }
}

export type AmountResult = { ok: true; value: string } | { ok: false; error: string };

/** ZIP 321: amount = 1*DIGIT [ "." 1*8DIGIT ], normalized without redundant zeros. */
export function normalizeAmount(input: string): AmountResult {
  const s = input.trim();
  if (!s) return { ok: false, error: 'Amount is required' };
  const m = /^(\d+)(?:\.(\d{1,8}))?$/.exec(s);
  if (!m) {
    if (/^\d*\.\d{9,}$/.test(s)) return { ok: false, error: 'Maximum 8 decimal places (1 zatoshi)' };
    return { ok: false, error: 'Use digits with an optional "." and up to 8 decimals' };
  }
  const whole = m[1].replace(/^0+(?=\d)/, '');
  const frac = (m[2] ?? '').replace(/0+$/, '');
  if (Number(whole) > MAX_ZEC || (Number(whole) === MAX_ZEC && frac)) {
    return { ok: false, error: 'Exceeds the 21,000,000 ZEC supply cap' };
  }
  if (/^0*$/.test(whole) && !frac) return { ok: false, error: 'Amount must be greater than 0' };
  return { ok: true, value: frac ? `${whole}.${frac}` : whole };
}

export function toZatoshi(normalized: string): bigint {
  const [whole, frac = ''] = normalized.split('.');
  return BigInt(whole) * 100_000_000n + BigInt(frac.padEnd(8, '0'));
}

export interface UriParts {
  address: string;
  amount: string;
  memo?: string;
}

export type BuildResult = { ok: true; uri: string; parts: UriParts } | { ok: false; errors: string[] };

export function buildZip321Uri(address: string, analysis: AddressAnalysis, amountInput: string, memo: string): BuildResult {
  const errors: string[] = [];
  if (!analysis.valid) errors.push(analysis.error ? `Address: ${analysis.error}` : 'Enter a valid Zcash address');

  const amount = normalizeAmount(amountInput);
  if (!amount.ok) errors.push(`Amount: ${amount.error}`);

  const memoBytes = utf8Bytes(memo);
  if (memoBytes.length > MAX_MEMO_BYTES) errors.push(`Memo: exceeds ${MAX_MEMO_BYTES} bytes`);
  if (memoBytes.length > 0 && analysis.valid && !analysis.shielded) {
    errors.push('Memo: ZIP 321 forbids a memo for transparent recipients');
  }

  if (errors.length || !amount.ok) return { ok: false, errors };

  const parts: UriParts = { address: address.trim(), amount: amount.value };
  let uri = `zcash:${parts.address}?amount=${parts.amount}`;
  if (memoBytes.length > 0) {
    parts.memo = base64UrlEncode(memoBytes);
    uri += `&memo=${parts.memo}`;
  }
  return { ok: true, uri, parts };
}
