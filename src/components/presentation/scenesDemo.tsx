import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { middle } from '@/components/presentation/demoData';
import { CheckRow, Headline, Kicker, Reveal, Typed, type SceneProps } from '@/components/presentation/stage';

function Unavailable({ what }: { what: string }) {
  return <p className="border border-signal p-8 font-mono text-[24px] uppercase text-signal">{what} could not be computed in this browser.</p>;
}

const RECEIVER: Record<string, string> = { orchard: 'Orchard', sapling: 'Sapling', p2pkh: 'P2PKH', p2sh: 'P2SH', unknown: 'Unknown' };

export function AddressScene({ t, demo }: SceneProps) {
  const { address, analysis } = demo;
  const receivers = analysis.receivers.map((r) => `${RECEIVER[r.type]} (${r.length} B)`).join(' + ') || '—';
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="03">Live address validation</Kicker>
      <Headline t={t}>
        Not a prefix guess. <br />
        <span className="text-signal">A full decode.</span>
      </Headline>
      <Reveal t={t} at={900} className="mt-12">
        <div className="border border-paper px-8 py-6 font-mono text-[24px] leading-[1.5] break-all">
          <Typed t={t} at={1000} text={address} cps={110} />
        </div>
      </Reveal>
      <div className="mt-auto grid grid-cols-[1.3fr_1fr] gap-12">
        <div>
          <Reveal t={t} at={3600}>
            <div className={`mb-2 flex items-center gap-4 px-6 py-4 font-mono text-[24px] font-semibold uppercase ${analysis.valid ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
              <ShieldCheck size={30} /> {analysis.valid ? 'Shielded (Unified / Orchard) — optimal privacy' : analysis.error}
            </div>
          </Reveal>
          <CheckRow t={t} at={4000} label="Network" value={analysis.network ?? 'unknown'} pass={analysis.network !== null} />
          <CheckRow t={t} at={4300} label="Bech32m + F4Jumble" value={analysis.valid ? 'checksum verified' : 'invalid'} pass={analysis.valid} />
          <CheckRow t={t} at={4600} label="Receivers" value={receivers} pass={analysis.valid} />
        </div>
        <Reveal t={t} at={5400}>
          <div className="border border-signal">
            <div className="flex items-center gap-4 bg-signal px-6 py-4 font-mono text-[24px] font-semibold uppercase text-paper">
              <ShieldOff size={30} /> t1… / t3…
            </div>
            <p className="p-6 text-[28px] font-semibold uppercase leading-[1.25]">
              Transparent address — no privacy. <span className="text-paper/60">Memo is blocked, as ZIP-321 requires.</span>
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

export function InvoiceScene({ t, demo }: SceneProps) {
  const { invoice, memo, memoBytes, zatoshi } = demo;
  if (!invoice.ok) return <Unavailable what="The invoice" />;
  const { parts, uri } = invoice;
  return (
    <div className="grid h-full grid-cols-[1fr_460px] gap-16">
      <div className="flex flex-col">
        <Kicker t={t} index="04">Create invoice</Kicker>
        <Headline t={t}>
          One form. <br />
          <span className="text-signal">One spec-exact URI.</span>
        </Headline>
        <div className="mt-12 border border-paper font-mono text-[24px]">
          <Reveal t={t} at={1000}>
            <div className="grid grid-cols-[220px_1fr] border-b border-paper/30 px-6 py-4">
              <span className="uppercase text-paper/60">Amount</span>
              <span>
                {parts.amount} ZEC <span className="text-paper/50">= {zatoshi.toLocaleString('en-US')} zatoshi</span>
              </span>
            </div>
          </Reveal>
          <Reveal t={t} at={1500}>
            <div className="grid grid-cols-[220px_1fr] px-6 py-4">
              <span className="uppercase text-paper/60">Memo</span>
              <span>
                {memo} <span className="text-paper/50">· {memoBytes} / 512 bytes</span>
              </span>
            </div>
          </Reveal>
        </div>
        <Reveal t={t} at={2300} className="mt-auto">
          <p className="mb-3 font-mono text-[20px] uppercase tracking-widest text-paper/60">ZIP-321 URI · memo → UTF-8 → Base64URL</p>
          <p className="break-all border border-paper px-6 py-5 font-mono text-[21px] leading-[1.5]">
            <span className="text-signal">zcash:</span>
            {middle(parts.address, 30, 14)}
            <span className="text-paper/50">?amount=</span>
            {parts.amount}
            <span className="text-paper/50">&amp;memo=</span>
            <Typed t={t} at={2600} text={parts.memo ?? ''} cps={30} className="text-signal" />
          </p>
        </Reveal>
      </div>
      <Reveal t={t} at={4200} className="self-center">
        <div className="border border-paper bg-paper p-5">
          <QRCodeSVG value={uri} size={420} level="M" bgColor="#FFFFFF" fgColor="#000000" />
        </div>
        <p className="mt-4 font-mono text-[18px] uppercase tracking-widest text-paper/60">Black on white · 1024 px PNG export</p>
      </Reveal>
    </div>
  );
}

export function VerifyScene({ t, demo }: SceneProps) {
  const payment = demo.decoded?.payments[0];
  if (!demo.decoded || demo.decoded.errors.length || !payment) return <Unavailable what="The URI decode" />;
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="05">Verify ZIP-321 URI</Kicker>
      <Headline t={t}>
        Decode it back. <br />
        <span className="text-signal">Prove the encoding.</span>
      </Headline>
      <div className="mt-auto">
        <CheckRow t={t} at={1100} label="Address" value={`${middle(payment.address, 22, 10)} · ${payment.analysis.valid ? 'checksum ok' : 'invalid'}`} pass={payment.analysis.valid} />
        <CheckRow t={t} at={1500} label="Network" value={payment.analysis.network ?? 'unknown'} pass={payment.analysis.network !== null} />
        <CheckRow t={t} at={1900} label="Amount" value={`${payment.amount} ZEC · ${payment.zatoshi?.toLocaleString('en-US')} zat`} pass={payment.amount !== undefined} />
        <CheckRow t={t} at={2300} label="Memo (Base64URL)" value={payment.memoRaw ?? '—'} pass={payment.memoRaw !== undefined} />
        <CheckRow t={t} at={2700} label="Memo (decoded)" value={`${payment.memo} · ${payment.memoBytes} bytes`} pass={payment.memo !== undefined} />
        <Reveal t={t} at={3500}>
          <div className={`mt-8 px-8 py-5 font-mono text-[26px] font-semibold uppercase ${payment.memo === demo.memo ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
            {payment.memo === demo.memo ? '✓ Decoded memo matches the form — byte for byte' : '✕ Memo mismatch'}
          </div>
        </Reveal>
      </div>
    </div>
  );
}

export function AuditScene({ t, demo }: SceneProps) {
  const { key, proof, audit } = demo;
  if (!audit || !proof.ok) return <Unavailable what="The audit" />;
  const verified = audit.verdict.startsWith('VERIFIED');
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="06">Viewing key auditor</Kicker>
      <Headline t={t}>
        The auditor sees <span className="text-signal">one payment.</span> <br />
        Not the wallet.
      </Headline>
      <Reveal t={t} at={1000} className="mt-10">
        <div className="grid grid-cols-3 border border-paper font-mono text-[22px]">
          <p className="px-6 py-4">
            <span className="block text-[18px] uppercase text-paper/50">Viewing key · read-only</span>
            {middle(demo.viewingKey, 16, 6)}
          </p>
          <p className="border-l border-paper px-6 py-4">
            <span className="block text-[18px] uppercase text-paper/50">Components</span>
            {key.components.map((c) => c.type).join(' + ')} · {key.network}
          </p>
          <p className="border-l border-paper px-6 py-4">
            <span className="block text-[18px] uppercase text-paper/50">Tx · {proof.proof.pool}</span>
            {middle(proof.proof.txid, 14, 6)}
          </p>
        </div>
      </Reveal>
      <div className="mt-auto">
        {audit.checks.map((c, i) => (
          <CheckRow key={c.field} t={t} at={2000 + i * 450} label={c.field} value={c.observed} pass={c.pass} />
        ))}
        <Reveal t={t} at={2000 + audit.checks.length * 450 + 400}>
          <div className={`mt-8 px-8 py-6 text-[44px] font-extrabold uppercase leading-none ${verified ? 'bg-paper text-ink' : 'bg-signal text-paper'}`}>
            {audit.verdict}
          </div>
        </Reveal>
      </div>
    </div>
  );
}

export function CertificateScene({ t, certificate, certError }: SceneProps) {
  if (certError) return <Unavailable what="The SHA-256 certificate" />;
  return (
    <div className="flex h-full flex-col">
      <Kicker t={t} index="07">Audit certificate</Kicker>
      <Headline t={t}>
        Exportable. <span className="text-signal">Honest.</span>
      </Headline>
      {certificate ? (
        <div className="mt-auto grid grid-cols-[1.3fr_1fr] gap-12">
          <div className="border border-paper font-mono">
            <Reveal t={t} at={1000}>
              <div className="border-b border-paper/30 px-8 py-6">
                <p className="mb-2 text-[18px] uppercase tracking-widest text-paper/50">Key fingerprint · SHA-256(key + txid)</p>
                <p className="break-all text-[22px]">{certificate.viewing_key.fingerprint_sha256}</p>
              </div>
            </Reveal>
            <Reveal t={t} at={1700}>
              <div className="border-b border-paper/30 px-8 py-6">
                <p className="mb-2 text-[18px] uppercase tracking-widest text-paper/50">Report SHA-256 · checksum, not a signature</p>
                <p className="break-all text-[22px] text-signal">{certificate.report_sha256}</p>
              </div>
            </Reveal>
            <Reveal t={t} at={2400}>
              <p className="px-8 py-6 text-[22px] uppercase leading-[1.4] text-paper/70">
                Viewing key excluded · fingerprint unique per transaction · certificates cannot be linked to one wallet
              </p>
            </Reveal>
          </div>
          <Reveal t={t} at={3200}>
            <div className="h-full border border-signal p-8">
              <p className="mb-6 font-mono text-[20px] uppercase tracking-widest text-signal">Not verified — stated openly</p>
              {certificate.scope.not_verified.map((s) => (
                <p key={s} className="mb-5 text-[24px] leading-[1.35]">
                  <span className="font-mono text-signal">✕ </span>
                  {s}
                </p>
              ))}
            </div>
          </Reveal>
        </div>
      ) : (
        <p className="mt-auto font-mono text-[24px] uppercase text-paper/60">Computing SHA-256 certificate…</p>
      )}
    </div>
  );
}
