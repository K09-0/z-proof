# Z-PROOF — Zcash Private Invoice & Viewing Key Auditor

Built for **Zcash Build Weekend Kazakhstan**.

A 100% client-side tool (no servers, zero telemetry, fonts bundled locally) for:

- **Create Invoice** — ZIP-321 payment request URIs + QR codes. Real ZIP-316 Unified Address decoding (Bech32m, F4Jumble, BLAKE2b), Sapling and transparent (Base58Check) validation, 8-decimal amounts, 512-byte UTF-8 memo encoded as Base64URL, local invoice history.
- **Verify ZIP-321 URI** — decodes any ZIP-321 URI back into address, amount and memo (multi-payment aware, rejects unknown `req-` params).
- **Viewing Key Auditor (Selective Disclosure)** — UFVK parsing, matching of a disclosed transaction against an expected invoice, verdict, JSON certificate (canonical JSON + SHA-256) and printable receipt. The viewing key never leaves the browser and is never exported; only a per-transaction fingerprint is.

## Run

```bash
npm install
npm run dev
npm run build
```

Stack: React, TypeScript, Vite, Tailwind CSS, qrcode.react, lucide-react.
