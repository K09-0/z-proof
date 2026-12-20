import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { AlertTriangle, Check, Copy, Download, Save } from 'lucide-react';
import type { Network } from '@/lib/zcash/address';
import type { BuildResult } from '@/lib/zcash/zip321';

interface Props {
  result: BuildResult;
  network: Network | null;
  alreadySaved: boolean;
  onSave: () => void;
}

type Flash = 'copied' | 'copy-failed' | 'downloaded' | 'saved' | null;

export function UriPanel({ result, network, alreadySaved, onSave }: Props) {
  const qrWrap = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState<Flash>(null);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(t);
  }, [flash]);

  const copy = async () => {
    if (!result.ok) return;
    try {
      await navigator.clipboard.writeText(result.uri);
      setFlash('copied');
    } catch {
      setFlash('copy-failed');
    }
  };

  const download = () => {
    const canvas = qrWrap.current?.querySelector('canvas');
    if (!canvas || !result.ok) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `zproof-invoice-${result.parts.amount}zec-${Date.now()}.png`;
    a.click();
    setFlash('downloaded');
  };

  const save = () => {
    onSave();
    setFlash('saved');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-paper/20 px-6 py-4 sm:px-8">
        <h3 className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-signal">D</span>
          <span className="text-sm font-semibold uppercase tracking-[0.12em]">ZIP-321 Payment Request</span>
        </h3>
        <span className={`font-mono text-[10px] uppercase tracking-widest ${result.ok ? 'text-paper' : 'text-paper/40'}`}>
          {result.ok ? '● Ready' : '○ Incomplete'}
        </span>
      </div>

      <div className="px-6 py-8 sm:px-8">
        <div ref={qrWrap} className="relative mx-auto aspect-square w-full max-w-[360px] border border-paper bg-paper">
          {result.ok ? (
            <QRCodeCanvas
              key={result.uri}
              value={result.uri}
              size={1024}
              level="M"
              marginSize={4}
              bgColor="#FFFFFF"
              fgColor="#000000"
              className="animate-enter"
              style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-ink p-8 text-center">
              <div className="grid grid-cols-3 gap-1 opacity-30">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className={`h-4 w-4 border border-paper ${i % 2 === 0 ? 'bg-paper' : ''}`} />
                ))}
              </div>
              <p className="label">QR renders once address and amount are valid</p>
            </div>
          )}
        </div>

        {result.ok && network && network !== 'mainnet' && (
          <p className="mx-auto mt-3 flex max-w-[360px] items-start gap-2 border border-signal px-3 py-2 font-mono text-[10px] uppercase leading-relaxed tracking-wider text-signal">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" />
            {network} address — scan with a {network} wallet. Mainnet wallets such as Zashi will reject it.
          </p>
        )}
      </div>

      <div className="border-t border-paper/20 px-6 py-6 sm:px-8">
        <p className="label mb-3">URI</p>
        {result.ok ? (
          <p className="break-all font-mono text-xs leading-relaxed">
            <span className="text-signal">zcash:</span>
            <span className="text-paper">{result.parts.address}</span>
            <span className="text-paper/40">?amount=</span>
            <span className="text-paper">{result.parts.amount}</span>
            {result.parts.memo && (
              <>
                <span className="text-paper/40">&amp;memo=</span>
                <span className="text-paper/80">{result.parts.memo}</span>
              </>
            )}
          </p>
        ) : (
          <ul className="space-y-1">
            {result.errors.map((e) => (
              <li key={e} className="font-mono text-[11px] uppercase tracking-wider text-paper/50">
                — {e}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto grid grid-cols-1 border-t border-paper/20 sm:grid-cols-3">
        <button type="button" onClick={copy} disabled={!result.ok} className="btn-primary border-0 py-4 sm:border-r sm:border-ink">
          {flash === 'copied' ? <Check size={14} /> : <Copy size={14} />}
          {flash === 'copied' ? 'Copied' : flash === 'copy-failed' ? 'Copy blocked' : 'Copy ZIP-321 URI'}
        </button>
        <button type="button" onClick={download} disabled={!result.ok} className="btn-ghost border-0 border-t border-paper/20 py-4 sm:border-l sm:border-t-0">
          {flash === 'downloaded' ? <Check size={14} /> : <Download size={14} />}
          {flash === 'downloaded' ? 'Downloaded' : 'Download QR (PNG)'}
        </button>
        <button type="button" onClick={save} disabled={!result.ok || alreadySaved} className="btn-ghost border-0 border-t border-paper/20 py-4 sm:border-l sm:border-t-0">
          {flash === 'saved' || alreadySaved ? <Check size={14} /> : <Save size={14} />}
          {flash === 'saved' ? 'Saved' : alreadySaved ? 'In History' : 'Save Invoice to Local History'}
        </button>
      </div>
    </div>
  );
}
