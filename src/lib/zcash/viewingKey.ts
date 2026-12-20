import type { Network } from '@/lib/zcash/address';
import { decodeUnified, encodeUnified, hexToBytes } from '@/lib/zcash/unified';

export type FvkComponentType = 'orchard' | 'sapling' | 'p2pkh' | 'unknown';

export interface FvkComponent {
  typecode: number;
  type: FvkComponentType;
  length: number;
}

export interface ViewingKeyAnalysis {
  network: Network | null;
  valid: boolean;
  error?: string;
  components: FvkComponent[];
}

const UFVK_HRP: Record<Network, string> = { mainnet: 'uview', testnet: 'uviewtest', regtest: 'uviewregtest' };

const PREFIXES: { prefix: string; network: Network }[] = [
  { prefix: 'uviewregtest1', network: 'regtest' },
  { prefix: 'uviewtest1', network: 'testnet' },
  { prefix: 'uview1', network: 'mainnet' },
];

// ZIP 316 FVK item encodings: P2PKH = chain code || compressed pubkey, Sapling = ak||nk||ovk||dk, Orchard = ak||nk||rivk.
const COMPONENT: Record<number, { type: FvkComponentType; length: number }> = {
  0: { type: 'p2pkh', length: 65 },
  2: { type: 'sapling', length: 128 },
  3: { type: 'orchard', length: 96 },
};

export const MAX_UFVK_CHARS = 1024;

export function analyzeViewingKey(input: string): ViewingKeyAnalysis {
  const key = input.trim();
  if (!key) return { network: null, valid: false, components: [] };
  if (key.length > MAX_UFVK_CHARS) {
    return { network: null, valid: false, error: `Too long to be a viewing key (over ${MAX_UFVK_CHARS} characters)`, components: [] };
  }

  const lower = key.toLowerCase();
  if (lower.startsWith('uivk')) {
    return { network: null, valid: false, error: 'This is an Incoming Viewing Key (uivk). A Full Viewing Key (uview) is required', components: [] };
  }
  const match = PREFIXES.find((p) => lower.startsWith(p.prefix));
  if (!match) return { network: null, valid: false, error: 'Expected prefix uview1… or uviewtest1…', components: [] };

  const decoded = decodeUnified(key, UFVK_HRP[match.network]);
  const components: FvkComponent[] = decoded.items.map((it) => ({
    typecode: it.typecode,
    type: COMPONENT[it.typecode]?.type ?? 'unknown',
    length: it.data.length,
  }));
  const fail = (error: string) => ({ network: match.network, valid: false, error, components });

  if (!decoded.ok) return fail(decoded.error);
  if (components.some((c) => c.typecode === 1)) return fail('P2SH has no viewing key encoding (typecode 0x01 not allowed)');
  const wrong = components.find((c) => COMPONENT[c.typecode] && COMPONENT[c.typecode].length !== c.length);
  if (wrong) return fail(`Wrong length for ${wrong.type} viewing key component`);
  if (!components.some((c) => c.type === 'orchard' || c.type === 'sapling')) return fail('No shielded viewing key component');

  return { network: match.network, valid: true, components };
}

// Sapling + Orchard FVK bytes from the official ZIP 316 test vectors (unified_full_viewing_keys.json, entry 17),
// re-encoded under the testnet HRP. Sandbox material only.
export const SAMPLE_TESTNET_UFVK = encodeUnified(UFVK_HRP.testnet, [
  { typecode: 2, data: hexToBytes('b7e107e0c3637526387c663dc51e2cb7f34416fa271e085246dea1015478a9b51f4f38acfee3e2d7ee3a1906c326d835948412f6647c218ed13b5d606f753d145ca102aa497e3f2190f50ca17873b6aca1a40612a540ca9eea6c4096f0db6dfa60e3822c1e69731a1e5013c7055a4348cf53e8bde2758f95b87a3a43c9e6ff6d') },
  { typecode: 3, data: hexToBytes('2d3c2f7796db54f14a1753b5201e2499da0973016b978f9a4f49f515cd1c3c2670403dc59e67aed5dbf58c2fe4b3490caf854596436bc6f98dcb325ad7a6f22c8e3ae8448f413b2592363947088f9ae1c9908fe60313c10749f4a36281908724') },
]);
