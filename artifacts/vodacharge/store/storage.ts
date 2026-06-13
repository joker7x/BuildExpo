import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Transaction {
  id: string;
  productName: string;
  type: 'fakka' | 'mared';
  date: number;
  amount: number;
  receiver: string;
  status: 'ok' | 'fail' | 'pend';
}

const TX_KEY = 'voda_transactions';
const BAL_KEY = 'voda_balance';
const MSISDN_KEY = 'voda_msisdn';

export const getTransactions = async (): Promise<Transaction[]> => {
  try {
    const data = await AsyncStorage.getItem(TX_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveTransaction = async (tx: Transaction): Promise<void> => {
  try {
    const txs = await getTransactions();
    txs.unshift(tx);
    await AsyncStorage.setItem(TX_KEY, JSON.stringify(txs));
  } catch {}
};

export const getBalance = async (): Promise<number | null> => {
  try {
    const data = await AsyncStorage.getItem(BAL_KEY);
    return data !== null ? parseFloat(data) : null;
  } catch {
    return null;
  }
};

export const setBalance = async (val: number): Promise<void> => {
  try {
    await AsyncStorage.setItem(BAL_KEY, val.toString());
  } catch {}
};

export const getMsisdn = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(MSISDN_KEY);
  } catch {
    return null;
  }
};

export const setMsisdn = async (val: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(MSISDN_KEY, val);
  } catch {}
};

export const clearAll = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([TX_KEY, BAL_KEY, MSISDN_KEY]);
  } catch {}
};
