import { QRCodeSVG } from 'qrcode.react';
import { Eye, FileText, Lock, ShieldCheck, WifiOff } from 'lucide-react';
import { LIVE_URL, REPO_URL } from '@/components/presentation/demoData';
import { Headline, Kicker, Reveal, type SceneProps } from '@/components/presentation/stage';

export function TitleScene({ t }: SceneProps) {
  return (
    <div className="flex h-full flex-col justify-between">
      <Reveal t={t} at={0} from="left">
        <p className="font-mono text-[22px] uppercase tracking-[0.3em] text-paper/60">Zcash Build Weekend · Kazakhstan</p>
      </Reveal>
      <div>
        <Reveal t={t} at={300}>
          <h1 className="text-[200px] font-extrabold leading-[0.9] tracking-tighter">
            Z-PROOF<span className="text-signal">.</span>
          </h1>
        </Reveal>
        <Reveal t={t} at={900}>
          <p className="mt-8 max-w-[1100px] text-[44px] font-semibold uppercase leading-[1.15] tracking-tight">
            Private Zcash invoices. <span className="text-signal">Provable</span> payments — without exposing the wallet.
          </p>
        </Reveal>
      </div>
      <Reveal t={t} at={1700}>
        <div className="grid grid-cols-3 border border-paper font-mono text-[22px] uppercase tracking-widest">
          {['ZIP-321 · Payment URIs', 'ZIP-316 · Unified Keys', '100% Client-side'].map((s, i) => (
            <span key={s} className={`px-6 py-5 ${i > 0 ? 'border-l border-paper' : ''}`}>
              {s}
            </span>
          ))}
        </div>
      </Reveal>
    </div>
  );
}

const LEAKS = ['Sender & receiver addresses', 'Exact amount', 'Full balance & history'];

export function ProblemScene({ t }: SceneProps) {
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="01">The problem</Kicker>
      <Headline t={t}>
        A transparent invoice <br />
        <span className="text-signal">publishes your business.</span>
      </Headline>
      <div className="mt-auto grid grid-cols-2 gap-16">
        <div>
          <Reveal t={t} at={1200}>
            <p className="mb-6 font-mono text-[22px] uppercase tracking-widest text-paper/60">t1… payment = public forever</p>
          </Reveal>
          {LEAKS.map((l, i) => (
            <Reveal key={l} t={t} at={1600 + i * 450} from="left">
              <p className="flex items-center gap-5 border-b border-paper/20 py-5 text-[34px] font-semibold uppercase">
                <span className="bg-signal px-3 py-1 font-mono text-[20px] text-paper">LEAK</span> {l}
              </p>
            </Reveal>
          ))}
        </div>
        <Reveal t={t} at={3400}>
          <div className="border border-paper p-10">
            <Eye size={48} strokeWidth={1.5} className="mb-6 text-signal" />
            <p className="text-[34px] font-semibold uppercase leading-[1.2]">
              And proving a payment to an auditor usually means handing over everything.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

export function SolutionScene({ t }: SceneProps) {
  const tools = [
    { icon: FileText, n: '01', title: 'Create invoice', text: 'Shielded address check → ZIP-321 URI → QR. Memo carries the invoice ID, encrypted on-chain.' },
    { icon: ShieldCheck, n: '02', title: 'Viewing key auditor', text: 'Read-only key + tx export → field-by-field match → hashed certificate. No spend authority.' },
  ];
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="02">The solution</Kicker>
      <Headline t={t}>
        Pay privately. <br />
        Disclose <span className="text-signal">selectively.</span>
      </Headline>
      <div className="mt-auto grid grid-cols-2 border border-paper">
        {tools.map(({ icon: Icon, n, title, text }, i) => (
          <Reveal key={n} t={t} at={1300 + i * 700} className={i > 0 ? 'border-l border-paper' : ''}>
            <div className="p-12">
              <div className="mb-10 flex items-center justify-between">
                <span className="font-mono text-[28px] text-signal">{n}</span>
                <Icon size={44} strokeWidth={1.5} />
              </div>
              <h3 className="mb-5 text-[46px] font-extrabold uppercase leading-none">{title}</h3>
              <p className="text-[26px] leading-[1.5] text-paper/70">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

const STACK = [
  ['Bech32 / Bech32m', 'BIP-173 / BIP-350 checksums'],
  ['F4Jumble', 'BLAKE2b Feistel, ZIP-316'],
  ['Base58Check', 'Transparent t-addresses'],
  ['60 / 60', 'Official ZIP-316 test vectors pass'],
];

export function TechScene({ t }: SceneProps) {
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="08">Under the hood</Kicker>
      <Headline t={t}>
        Real cryptography. <br />
        <span className="text-signal">Zero mocks.</span>
      </Headline>
      <div className="mt-auto grid grid-cols-[1.4fr_1fr] gap-12">
        <div className="border border-paper">
          {STACK.map(([a, b], i) => (
            <Reveal key={a} t={t} at={1100 + i * 380} from="left">
              <div className={`grid grid-cols-[340px_1fr] items-center px-8 py-6 ${i > 0 ? 'border-t border-paper/30' : ''}`}>
                <span className="font-mono text-[30px] font-semibold">{a}</span>
                <span className="font-mono text-[22px] uppercase tracking-wider text-paper/60">{b}</span>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="flex flex-col gap-6">
          {[
            { icon: WifiOff, text: 'Zero network requests. Fonts bundled, no analytics, no backend.' },
            { icon: Lock, text: 'Viewing key never leaves the browser and never enters the certificate.' },
          ].map(({ icon: Icon, text }, i) => (
            <Reveal key={text} t={t} at={2700 + i * 500}>
              <div className="flex gap-6 border border-paper p-8">
                <Icon size={36} strokeWidth={1.5} className="shrink-0 text-signal" />
                <p className="text-[26px] font-semibold uppercase leading-[1.25]">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OutroScene({ t }: SceneProps) {
  return (
    <div className="grid h-full grid-cols-[1fr_auto] items-end gap-20">
      <div className="flex h-full flex-col">
        <Reveal t={t} at={0} from="left">
          <p className="font-mono text-[22px] uppercase tracking-[0.3em] text-paper/60">Try it now · runs entirely in your browser</p>
        </Reveal>
        <Reveal t={t} at={300} className="mt-auto">
          <h2 className="text-[150px] font-extrabold uppercase leading-[0.9] tracking-tighter">
            Z-PROOF<span className="text-signal">.</span>
          </h2>
        </Reveal>
        <Reveal t={t} at={900}>
          <div className="mt-12 border border-paper font-mono text-[30px]">
            <p className="border-b border-paper px-8 py-5">
              <span className="text-signal">LIVE&nbsp;&nbsp;</span>
              {LIVE_URL.replace('https://', '')}
            </p>
            <p className="px-8 py-5">
              <span className="text-signal">CODE&nbsp;&nbsp;</span>
              {REPO_URL.replace('https://', '')}
            </p>
          </div>
        </Reveal>
      </div>
      <Reveal t={t} at={1400}>
        <div className="border border-paper bg-paper p-6">
          <QRCodeSVG value={LIVE_URL} size={340} level="M" bgColor="#FFFFFF" fgColor="#000000" />
        </div>
        <p className="mt-4 text-center font-mono text-[20px] uppercase tracking-widest text-paper/60">Scan to open</p>
      </Reveal>
    </div>
  );
}
