import { useEffect, useState } from 'react';
import { MonitorPlay, ShieldHalf } from 'lucide-react';
import { AuditorView } from '@/components/audit/AuditorView';
import { CreateInvoiceView } from '@/components/CreateInvoiceView';
import { Presentation } from '@/components/presentation/Presentation';
import { useInvoiceHistory } from '@/hooks/useInvoiceHistory';
import type { Network } from '@/lib/zcash/address';

type Tab = 'create' | 'audit';

const TABS: { id: Tab; index: string; label: string }[] = [
  { id: 'create', index: '01', label: 'Create Invoice' },
  { id: 'audit', index: '02', label: 'Viewing Key Auditor (Selective Disclosure)' },
];

const NETWORKS = ['mainnet', 'testnet'] as const;
const NETWORK_KEY = 'zproof.network.v1';
const PRESENT_HASH = '#present';

function parseHash(): { open: boolean; scene: number } {
  const m = /^#present(?:\/(\d{1,2}))?$/.exec(window.location.hash);
  return { open: m !== null, scene: m?.[1] ? Number(m[1]) - 1 : 0 };
}

function usePresentationRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const sync = () => setRoute(parseHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const show = () => {
    window.location.hash = PRESENT_HASH;
  };
  const hide = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setRoute({ open: false, scene: 0 });
  };
  return { ...route, show, hide };
}

function initialNetwork(): Network {
  try {
    return localStorage.getItem(NETWORK_KEY) === 'testnet' ? 'testnet' : 'mainnet';
  } catch {
    return 'mainnet';
  }
}

export default function App() {
  const [tab, setTab] = useState<Tab>('create');
  const history = useInvoiceHistory();
  const [network, setNetwork] = useState<Network>(initialNetwork);
  const presentation = usePresentationRoute();

  useEffect(() => {
    try {
      localStorage.setItem(NETWORK_KEY, network);
    } catch {
      /* storage unavailable: keep in-memory choice */
    }
  }, [network]);

  return (
    <div className="min-h-screen bg-ink text-paper print:min-h-0 print:bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 print:max-w-none print:p-0">
        <header className="sticky top-0 z-20 grid grid-cols-[minmax(0,1fr)_auto] border-x border-b border-paper/20 bg-ink md:grid-cols-[auto_minmax(0,1fr)_auto] print:hidden">
          <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:px-6">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-signal">
              <ShieldHalf size={17} strokeWidth={2.25} />
            </div>
            <h1 className="min-w-0 truncate font-mono text-sm font-semibold uppercase tracking-[0.08em] sm:text-base">
              Z-PROOF <span className="text-signal">//</span> ZIP-321
            </h1>
          </div>
          <div className="col-span-2 flex items-center border-t border-paper/20 px-4 py-2 sm:px-6 md:order-none md:col-span-1 md:border-l md:border-t-0 order-last">
            <span className="inline-flex items-center gap-2 border border-paper/40 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]">
              <span className="h-1.5 w-1.5 bg-signal" aria-hidden />
              100% Client-side • Zero telemetry
            </span>
          </div>
          <div className="flex border-l border-paper/20" role="radiogroup" aria-label="Network">
            {NETWORKS.map((n) => {
              const active = network === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setNetwork(n)}
                  className={`border-r border-paper/20 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors last:border-r-0 sm:px-5 sm:text-[11px] ${
                    active ? (n === 'mainnet' ? 'bg-paper text-ink' : 'bg-signal text-paper') : 'text-paper/50 hover:bg-paper/[0.06] hover:text-paper'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </header>

        <nav className="flex flex-col border-x border-b border-paper/20 font-mono text-xs uppercase tracking-[0.14em] sm:flex-row print:hidden" role="tablist" aria-label="Sections">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-3 border-b border-paper/20 px-6 py-4 text-left transition-colors last:border-b-0 sm:border-b-0 sm:border-r sm:px-8 ${
                  active ? 'bg-paper font-semibold text-ink' : 'text-paper/60 hover:bg-paper/[0.06] hover:text-paper'
                }`}
              >
                <span className="text-signal">{t.index}</span> {t.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={presentation.show}
            className="group flex items-center gap-3 border-t border-paper/20 px-6 py-4 text-left text-paper/60 transition-colors hover:bg-signal hover:text-paper sm:ml-auto sm:border-l sm:border-t-0 sm:px-8"
          >
            <MonitorPlay size={14} className="text-signal transition-colors group-hover:text-paper" /> Pitch Presentation
          </button>
        </nav>

        <div className={tab === 'create' ? 'print:hidden' : 'hidden'}>
          <CreateInvoiceView history={history} network={network} onNetwork={setNetwork} />
        </div>
        <div className={tab === 'audit' ? 'pb-12' : 'hidden'}>
          <AuditorView invoices={history.invoices} network={network} onNetwork={setNetwork} />
        </div>

        <footer className="flex flex-wrap justify-between gap-2 border-t border-paper/20 py-6 font-mono text-[10px] uppercase tracking-widest text-paper/40 print:hidden">
          <span>Z-PROOF · No servers · No tracking · No custody</span>
          <span>Bech32m · F4Jumble · BLAKE2b · SHA-256 verified locally</span>
        </footer>
      </div>
      {presentation.open && <Presentation key={presentation.scene} startScene={presentation.scene} onExit={presentation.hide} />}
    </div>
  );
}
