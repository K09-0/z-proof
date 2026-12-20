import { useCallback, useEffect, useState } from 'react';
import type { AddressKind, Network } from '@/lib/zcash/address';

export interface SavedInvoice {
  id: string;
  createdAt: number;
  address: string;
  kind: AddressKind;
  network: Network;
  amount: string;
  memo: string;
  uri: string;
}

const STORAGE_KEY = 'zproof.invoices.v1';

function isSavedInvoice(v: unknown): v is SavedInvoice {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.createdAt === 'number' &&
    typeof o.address === 'string' &&
    typeof o.kind === 'string' &&
    typeof o.network === 'string' &&
    typeof o.amount === 'string' &&
    typeof o.memo === 'string' &&
    typeof o.uri === 'string'
  );
}

function load(): SavedInvoice[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isSavedInvoice) : [];
  } catch {
    return [];
  }
}

export function useInvoiceHistory() {
  const [invoices, setInvoices] = useState<SavedInvoice[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
    } catch {
      // Storage full or disabled; the in-memory list still works for this session.
    }
  }, [invoices]);

  const save = useCallback((invoice: Omit<SavedInvoice, 'id' | 'createdAt'>) => {
    setInvoices((prev) => [{ ...invoice, id: crypto.randomUUID(), createdAt: Date.now() }, ...prev]);
  }, []);

  const remove = useCallback((id: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== id));
  }, []);

  return { invoices, save, remove };
}
