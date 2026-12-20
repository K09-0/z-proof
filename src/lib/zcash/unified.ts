import { bech32Decode, bech32Encode } from '@/lib/zcash/bech32';
import { f4jumble, f4jumbleInv } from '@/lib/zcash/f4jumble';

// ZIP 316 Unified container (shared by Unified Addresses and Unified Viewing Keys):
// Bech32m( F4Jumble( TLV items || HRP padded to 16 bytes ) ), items in ascending typecode order.

export interface UnifiedItem {
  typecode: number;
  data: Uint8Array;
}

export type UnifiedDecoded = { ok: true; hrp: string; items: UnifiedItem[] } | { ok: false; error: string; items: UnifiedItem[] };

function readCompactSize(buf: Uint8Array, off: number): [number, number] | null {
  if (off >= buf.length) return null;
  const first = buf[off];
  if (first < 0xfd) return [first, off + 1];
  const size = first === 0xfd ? 2 : first === 0xfe ? 4 : 0;
  if (size === 0 || off + 1 + size > buf.length) return null;
  let v = 0;
  for (let i = size - 1; i >= 0; i--) v = v * 256 + buf[off + 1 + i];
  const min = size === 2 ? 0xfd : 0x10000;
  return v < min ? null : [v, off + 1 + size];
}

function writeCompactSize(n: number): number[] {
  if (n < 0xfd) return [n];
  return [0xfd, n & 0xff, (n >> 8) & 0xff];
}

function hrpPadding(hrp: string): Uint8Array {
  const pad = new Uint8Array(16);
  pad.set(new TextEncoder().encode(hrp));
  return pad;
}

export function decodeUnified(encoded: string, expectedHrp: string): UnifiedDecoded {
  const decoded = bech32Decode(encoded, 'bech32m');
  if (!decoded.ok) return { ok: false, error: decoded.error, items: [] };
  if (decoded.hrp !== expectedHrp) return { ok: false, error: 'Unexpected HRP', items: [] };

  let raw: Uint8Array;
  try {
    raw = f4jumbleInv(decoded.bytes);
  } catch {
    return { ok: false, error: 'Invalid length for a Unified encoding', items: [] };
  }

  const pad = hrpPadding(decoded.hrp);
  if (!raw.slice(-16).every((b, i) => b === pad[i])) {
    return { ok: false, error: 'F4Jumble padding mismatch', items: [] };
  }

  const body = raw.slice(0, -16);
  const items: UnifiedItem[] = [];
  let off = 0;
  while (off < body.length) {
    const tc = readCompactSize(body, off);
    if (!tc) return { ok: false, error: 'Malformed typecode', items };
    const ln = readCompactSize(body, tc[1]);
    if (!ln) return { ok: false, error: 'Malformed item length', items };
    const [typecode] = tc;
    const [length, start] = ln;
    if (start + length > body.length) return { ok: false, error: 'Truncated item', items };
    const prev = items[items.length - 1];
    if (prev && prev.typecode >= typecode) {
      return { ok: false, error: 'Items out of typecode order or duplicated', items };
    }
    items.push({ typecode, data: body.slice(start, start + length) });
    off = start + length;
  }
  return { ok: true, hrp: decoded.hrp, items };
}

export function encodeUnified(hrp: string, items: UnifiedItem[]): string {
  const body: number[] = [];
  [...items]
    .sort((a, b) => a.typecode - b.typecode)
    .forEach((it) => body.push(...writeCompactSize(it.typecode), ...writeCompactSize(it.data.length), ...it.data));
  const raw = new Uint8Array([...body, ...hrpPadding(hrp)]);
  return bech32Encode(hrp, f4jumble(raw), 'bech32m');
}

export function hexToBytes(hex: string): Uint8Array {
  return new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)));
}
