import { useMemo, useRef, useState } from 'react';
import { InvoiceForm } from '@/components/InvoiceForm';
import { InvoiceHistory } from '@/components/InvoiceHistory';
import { UriPanel } from '@/components/UriPanel';
import { UriVerifier } from '@/components/UriVerifier';
import type { SavedInvoice, useInvoiceHistory } from '@/hooks/useInvoiceHistory';
import { analyzeAddress, DEMO_TESTNET_UA, type Network } from '@/lib/zcash/address';
import { buildZip321Uri } from '@/lib/zcash/zip321';

type History = ReturnType<typeof useInvoiceHistory>;

interface Props {
  history: History;
  network: Network;
  onNetwork: (n: Network) => void;
}

export function CreateInvoiceView({ history, network, onNetwork }: Props) {
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const topRef = useRef<HTMLDivElement>(null);
  const { invoices, save, remove } = history;

  const analysis = useMemo(() => analyzeAddress(address), [address]);
  const result = useMemo(() => buildZip321Uri(address, analysis, amount, memo), [address, analysis, amount, memo]);
  const alreadySaved = result.ok && invoices.some((i) => i.uri === result.uri);

  const handleSave = () => {
    if (!result.ok || !analysis.kind || !analysis.network) return;
    save({ address: result.parts.address, kind: analysis.kind, network: analysis.network, amount: result.parts.amount, memo, uri: result.uri });
  };

  const handleOpen = (inv: SavedInvoice) => {
    setAddress(inv.address);
    setAmount(inv.amount);
    setMemo(inv.memo);
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div ref={topRef} className="scroll-mt-4">
      <div className="border-x border-b border-paper/20 px-6 py-10 sm:px-8 lg:py-14">
        <p className="label mb-4 text-signal">01 / Create Invoice</p>
        <h2 className="max-w-3xl text-4xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
          Request payment.
          <br />
          Reveal nothing.
        </h2>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-paper/70">
          Builds a standards-exact ZIP-321 payment URI and scannable QR. Unified, Sapling and transparent addresses are
          verified by checksum and decoded receiver-by-receiver in your browser — nothing leaves this page.
        </p>
      </div>

      <main className="grid grid-cols-1 border-x border-b border-paper/20 lg:grid-cols-12">
        <div className="min-w-0 border-b border-paper/20 lg:col-span-7 lg:border-b-0 lg:border-r">
          <InvoiceForm
            address={address}
            amount={amount}
            memo={memo}
            analysis={analysis}
            network={network}
            onAddress={setAddress}
            onAmount={setAmount}
            onMemo={setMemo}
            onInsertDemo={() => {
              setAddress(DEMO_TESTNET_UA);
              onNetwork('testnet');
            }}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <UriPanel result={result} network={analysis.network} alreadySaved={alreadySaved} onSave={handleSave} />
        </div>
      </main>

      <UriVerifier generatedUri={result.ok ? result.uri : null} formMemo={memo} />

      <div className="py-12">
        <InvoiceHistory invoices={invoices} onOpen={handleOpen} onDelete={remove} />
      </div>
    </div>
  );
}
