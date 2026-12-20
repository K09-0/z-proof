import { blake2b } from '@/lib/zcash/blake2b';

// ZIP 316, "Jumbling": a 4-round unkeyed Feistel construction over BLAKE2b.

const MIN_LEN = 48;
const MAX_LEN = 4194368;

function personal(tag: string, i: number, j = 0): Uint8Array {
  const p = new Uint8Array(16);
  p.set(new TextEncoder().encode(tag));
  p[13] = i;
  p[14] = j & 0xff;
  p[15] = (j >> 8) & 0xff;
  return p;
}

function hRound(i: number, u: Uint8Array, outLen: number): Uint8Array {
  return blake2b(u, outLen, personal('UA_F4Jumble_H', i));
}

function gRound(i: number, u: Uint8Array, outLen: number): Uint8Array {
  const out = new Uint8Array(outLen);
  const blocks = Math.ceil(outLen / 64);
  for (let j = 0; j < blocks; j++) {
    const chunk = blake2b(u, 64, personal('UA_F4Jumble_G', i, j));
    out.set(chunk.subarray(0, Math.min(64, outLen - j * 64)), j * 64);
  }
  return out;
}

function xor(a: Uint8Array, b: Uint8Array): Uint8Array {
  return a.map((v, i) => v ^ b[i]);
}

function split(m: Uint8Array): [Uint8Array, Uint8Array] {
  if (m.length < MIN_LEN || m.length > MAX_LEN) {
    throw new Error(`F4Jumble input must be ${MIN_LEN}..${MAX_LEN} bytes`);
  }
  const lL = Math.min(64, Math.floor(m.length / 2));
  return [m.slice(0, lL), m.slice(lL)];
}

export function f4jumble(m: Uint8Array): Uint8Array {
  const [a, b] = split(m);
  const x = xor(b, gRound(0, a, b.length));
  const y = xor(a, hRound(0, x, a.length));
  const d = xor(x, gRound(1, y, x.length));
  const c = xor(y, hRound(1, d, y.length));
  return new Uint8Array([...c, ...d]);
}

export function f4jumbleInv(m: Uint8Array): Uint8Array {
  const [c, d] = split(m);
  const y = xor(c, hRound(1, d, c.length));
  const x = xor(d, gRound(1, y, d.length));
  const a = xor(y, hRound(0, x, y.length));
  const b = xor(x, gRound(0, a, x.length));
  return new Uint8Array([...a, ...b]);
}
