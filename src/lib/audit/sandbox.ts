import { base64UrlEncode, utf8Bytes } from '@/lib/zcash/zip321';
import { SAMPLE_TESTNET_UFVK } from '@/lib/zcash/viewingKey';

const SANDBOX_INVOICE_ID = 'INV-SANDBOX-0001 · Audit demo';
const SANDBOX_AMOUNT = '0.25';

// Illustrative export only: this txid is SHA-256("z-proof testnet sandbox transaction 0001"), not a broadcast transaction.
const sandboxTx = {
  _sandbox: 'TESTNET SANDBOX — illustrative export, not a broadcast transaction',
  txid: '9896b458fdd082953f093c1793b2ab1c557091196117ae9136d607b7843ee215',
  amount: SANDBOX_AMOUNT,
  memo_base64url: base64UrlEncode(utf8Bytes(SANDBOX_INVOICE_ID)),
  block_height: 3_100_000,
  pool: 'orchard',
};

export const SANDBOX_BUNDLE = {
  viewingKey: SAMPLE_TESTNET_UFVK,
  invoiceId: SANDBOX_INVOICE_ID,
  amount: SANDBOX_AMOUNT,
  txJson: JSON.stringify(sandboxTx, null, 2),
};
