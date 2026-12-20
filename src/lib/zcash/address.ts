import { base58CheckDecode } from '@/lib/zcash/base58check';
import { bech32Decode } from '@/lib/zcash/bech32';
import { decodeUnified, encodeUnified, hexToBytes } from '@/lib/zcash/unified';

export type Network = 'mainnet' | 'testnet' | 'regtest';
export type AddressKind = 'unified' | 'sapling' | 'p2pkh' | 'p2sh' | 'tex';
export type ReceiverType = 'orchard' | 'sapling' | 'p2pkh' | 'p2sh' | 'unknown';

export interface Receiver {
  typecode: number;
  type: ReceiverType;
  length: number;
}

export interface AddressAnalysis {
  kind: AddressKind | null;
  network: Network | null;
  shielded: boolean;
  valid: boolean;
  error?: string;
  receivers: Receiver[];
}

const PREFIXES: { prefix: string; kind: AddressKind; network: Network }[] = [
  { prefix: 'uregtest1', kind: 'unified', network: 'regtest' },
  { prefix: 'utest1', kind: 'unified', network: 'testnet' },
  { prefix: 'u1', kind: 'unified', network: 'mainnet' },
  { prefix: 'zregtestsapling1', kind: 'sapling', network: 'regtest' },
  { prefix: 'ztestsapling1', kind: 'sapling', network: 'testnet' },
  { prefix: 'zs1', kind: 'sapling', network: 'mainnet' },
  { prefix: 'textest1', kind: 'tex', network: 'testnet' },
  { prefix: 'tex1', kind: 'tex', network: 'mainnet' },
  { prefix: 't1', kind: 'p2pkh', network: 'mainnet' },
  { prefix: 't3', kind: 'p2sh', network: 'mainnet' },
  { prefix: 'tm', kind: 'p2pkh', network: 'testnet' },
  { prefix: 't2', kind: 'p2sh', network: 'testnet' },
];

const UA_HRP: Record<Network, string> = { mainnet: 'u', testnet: 'utest', regtest: 'uregtest' };

const T_VERSION: Record<string, { kind: AddressKind; network: Network }> = {
  '1cb8': { kind: 'p2pkh', network: 'mainnet' },
  '1cbd': { kind: 'p2sh', network: 'mainnet' },
  '1d25': { kind: 'p2pkh', network: 'testnet' },
  '1cba': { kind: 'p2sh', network: 'testnet' },
};

const RECEIVER_LEN: Record<number, { type: ReceiverType; length: number }> = {
  0: { type: 'p2pkh', length: 20 },
  1: { type: 'p2sh', length: 20 },
  2: { type: 'sapling', length: 43 },
  3: { type: 'orchard', length: 43 },
};

function parseUnified(addr: string, network: Network): Pick<AddressAnalysis, 'valid' | 'error' | 'receivers'> {
  const decoded = decodeUnified(addr, UA_HRP[network]);
  const receivers: Receiver[] = decoded.items.map((it) => ({
    typecode: it.typecode,
    type: RECEIVER_LEN[it.typecode]?.type ?? 'unknown',
    length: it.data.length,
  }));
  if (!decoded.ok) return { valid: false, error: decoded.error, receivers };

  const wrong = receivers.find((r) => RECEIVER_LEN[r.typecode] && RECEIVER_LEN[r.typecode].length !== r.length);
  if (wrong) return { valid: false, error: `Wrong length for ${wrong.type} receiver`, receivers };

  const types = receivers.map((r) => r.type);
  if (types.includes('p2pkh') && types.includes('p2sh')) {
    return { valid: false, error: 'Cannot contain both P2PKH and P2SH receivers', receivers };
  }
  if (!receivers.some((r) => r.typecode >= 2)) {
    return { valid: false, error: 'No shielded receiver present', receivers };
  }
  return { valid: true, receivers };
}

export const MAX_ADDRESS_CHARS = 512;

export function analyzeAddress(input: string): AddressAnalysis {
  const addr = input.trim();
  if (addr.length > MAX_ADDRESS_CHARS) {
    return { kind: null, network: null, shielded: false, valid: false, error: `Too long to be a Zcash address (over ${MAX_ADDRESS_CHARS} characters)`, receivers: [] };
  }
  const match = PREFIXES.find((p) => addr.toLowerCase().startsWith(p.prefix));
  if (!match) {
    return {
      kind: null,
      network: null,
      shielded: false,
      valid: false,
      error: addr ? 'Unrecognized Zcash address prefix' : undefined,
      receivers: [],
    };
  }

  const base = { kind: match.kind, network: match.network, receivers: [] as Receiver[] };

  if (match.kind === 'unified') {
    return { ...base, shielded: true, ...parseUnified(addr, match.network) };
  }

  if (match.kind === 'sapling') {
    const d = bech32Decode(addr, 'bech32');
    if (!d.ok) return { ...base, shielded: true, valid: false, error: d.error };
    if (d.bytes.length !== 43) return { ...base, shielded: true, valid: false, error: 'Sapling payload must be 43 bytes' };
    return { ...base, shielded: true, valid: true };
  }

  if (match.kind === 'tex') {
    const d = bech32Decode(addr, 'bech32m');
    if (!d.ok) return { ...base, shielded: false, valid: false, error: d.error };
    if (d.bytes.length !== 20) return { ...base, shielded: false, valid: false, error: 'TEX payload must be 20 bytes' };
    return { ...base, shielded: false, valid: true };
  }

  const d = base58CheckDecode(addr);
  if (!d.ok) return { ...base, shielded: false, valid: false, error: d.error };
  const version = Array.from(d.payload.slice(0, 2), (b) => b.toString(16).padStart(2, '0')).join('');
  const meta = T_VERSION[version];
  if (d.payload.length !== 22 || !meta || meta.kind !== match.kind || meta.network !== match.network) {
    return { ...base, shielded: false, valid: false, error: 'Invalid transparent address version or length' };
  }
  return { ...base, shielded: false, valid: true };
}

// Orchard raw receiver from the official ZIP 316 test vectors (zcash-test-vectors, unified_address.json),
// re-encoded under the testnet HRP. Receiver bytes are network-independent.
export const DEMO_TESTNET_UA = encodeUnified(UA_HRP.testnet, [
  { typecode: 3, data: hexToBytes('cecbe5e689a453a3fe10ccf7617e6c1fb382819d7fc9200a1f42092ac84a30378f8c1fb90dff71a6d5042d') },
]);
