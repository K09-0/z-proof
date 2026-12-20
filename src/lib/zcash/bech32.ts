const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

export type Bech32Variant = 'bech32' | 'bech32m';
const CONST: Record<Bech32Variant, number> = { bech32: 1, bech32m: 0x2bc830a3 };

function polymod(values: number[]): number {
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = (((chk & 0x1ffffff) << 5) ^ v) >>> 0;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk = (chk ^ GEN[i]) >>> 0;
  }
  return chk;
}

function hrpExpand(hrp: string): number[] {
  const out: number[] = [];
  for (const c of hrp) out.push(c.charCodeAt(0) >> 5);
  out.push(0);
  for (const c of hrp) out.push(c.charCodeAt(0) & 31);
  return out;
}

function convertBits(data: ArrayLike<number>, from: number, to: number, pad: boolean): number[] | null {
  let acc = 0;
  let bits = 0;
  const out: number[] = [];
  const maxv = (1 << to) - 1;
  for (let i = 0; i < data.length; i++) {
    acc = (acc << from) | data[i];
    bits += from;
    while (bits >= to) {
      bits -= to;
      out.push((acc >> bits) & maxv);
    }
    acc &= (1 << bits) - 1;
  }
  if (pad) {
    if (bits > 0) out.push((acc << (to - bits)) & maxv);
  } else if (bits >= from || ((acc << (to - bits)) & maxv) !== 0) {
    return null;
  }
  return out;
}

export type Bech32Decoded = { ok: true; hrp: string; bytes: Uint8Array } | { ok: false; error: string };

/** Decodes without the BIP-173 90-char limit, since Unified Addresses exceed it (ZIP 316). */
export function bech32Decode(input: string, variant: Bech32Variant): Bech32Decoded {
  if (input !== input.toLowerCase() && input !== input.toUpperCase()) {
    return { ok: false, error: 'Mixed upper/lower case is not allowed' };
  }
  const str = input.toLowerCase();
  const sep = str.lastIndexOf('1');
  if (sep < 1 || sep + 7 > str.length) return { ok: false, error: 'Missing separator or checksum' };
  const hrp = str.slice(0, sep);
  const data: number[] = [];
  for (const c of str.slice(sep + 1)) {
    const v = CHARSET.indexOf(c);
    if (v === -1) return { ok: false, error: `Invalid character "${c}"` };
    data.push(v);
  }
  if (polymod([...hrpExpand(hrp), ...data]) !== CONST[variant]) {
    return { ok: false, error: `${variant === 'bech32m' ? 'Bech32m' : 'Bech32'} checksum mismatch` };
  }
  const bytes = convertBits(data.slice(0, -6), 5, 8, false);
  if (!bytes) return { ok: false, error: 'Invalid padding' };
  return { ok: true, hrp, bytes: new Uint8Array(bytes) };
}

export function bech32Encode(hrp: string, bytes: Uint8Array, variant: Bech32Variant): string {
  const data = convertBits(bytes, 8, 5, true) ?? [];
  const values = [...hrpExpand(hrp), ...data, 0, 0, 0, 0, 0, 0];
  const mod = polymod(values) ^ CONST[variant];
  const checksum = Array.from({ length: 6 }, (_, i) => (mod >>> (5 * (5 - i))) & 31);
  return hrp + '1' + [...data, ...checksum].map((v) => CHARSET[v]).join('');
}
