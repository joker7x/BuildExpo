import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Transaction {
  id: string;
  productName: string;
  lbl?: string;
  type: 'fakka' | 'mared';
  date: number;
  amount: number;
  receiver: string;
  status: 'ok' | 'fail' | 'pend';
}

export interface SavedAccount {
  msisdn: string;
  label: string;
  addedAt: number;
}

const TX_KEY = 'voda_transactions';
const BAL_KEY = 'voda_balance';
const MSISDN_KEY = 'voda_msisdn';
const ACCOUNTS_KEY = 'voda_accounts';
const ACTIVE_MSISDN_KEY = 'voda_active_msisdn';

// ─── Transactions ────────────────────────────────────────
export const getTransactions = async (): Promise<Transaction[]> => {
  try {
    const data = await AsyncStorage.getItem(TX_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

export const saveTransaction = async (tx: Transaction): Promise<void> => {
  try {
    const txs = await getTransactions();
    txs.unshift(tx);
    await AsyncStorage.setItem(TX_KEY, JSON.stringify(txs));
  } catch {}
};

// ─── Balance ─────────────────────────────────────────────
export const getBalance = async (): Promise<number | null> => {
  try {
    const data = await AsyncStorage.getItem(BAL_KEY);
    return data !== null ? parseFloat(data) : null;
  } catch { return null; }
};

export const setBalance = async (val: number): Promise<void> => {
  try { await AsyncStorage.setItem(BAL_KEY, val.toString()); } catch {}
};

// ─── Single MSISDN (legacy, kept for compat) ─────────────
export const getMsisdn = async (): Promise<string | null> => {
  try { return await AsyncStorage.getItem(MSISDN_KEY); } catch { return null; }
};

export const setMsisdn = async (val: string): Promise<void> => {
  try { await AsyncStorage.setItem(MSISDN_KEY, val); } catch {}
};

// ─── Multi-account ────────────────────────────────────────
export const getSavedAccounts = async (): Promise<SavedAccount[]> => {
  try {
    const data = await AsyncStorage.getItem(ACCOUNTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

export const saveSavedAccounts = async (accounts: SavedAccount[]): Promise<void> => {
  try { await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); } catch {}
};

export const getActiveMsisdn = async (): Promise<string | null> => {
  try { return await AsyncStorage.getItem(ACTIVE_MSISDN_KEY); } catch { return null; }
};

export const setActiveMsisdn = async (msisdn: string): Promise<void> => {
  try { await AsyncStorage.setItem(ACTIVE_MSISDN_KEY, msisdn); } catch {}
};

// ─── Clear ───────────────────────────────────────────────
export const clearAll = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([TX_KEY, BAL_KEY, MSISDN_KEY, ACCOUNTS_KEY, ACTIVE_MSISDN_KEY]);
  } catch {}
};
