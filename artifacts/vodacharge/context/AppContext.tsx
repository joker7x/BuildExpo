import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { clearAll, getBalance, getMsisdn, getTransactions, setBalance as storeBalance, setMsisdn as storeMsisdn, Transaction } from '@/store/storage';

interface AppState {
  loggedIn: boolean;
  msisdn: string | null;
  accessToken: string | null;
  balance: number | null;
  transactions: Transaction[];
  login: (msisdn: string, token: string, bal?: number) => Promise<void>;
  logout: () => Promise<void>;
  addTransaction: (tx: Transaction) => void;
  updateBalance: (val: number) => Promise<void>;
  reloadTransactions: () => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [msisdn, setMsisdn] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    (async () => {
      const [storedMsisdn, storedBal, storedTxs] = await Promise.all([
        getMsisdn(),
        getBalance(),
        getTransactions(),
      ]);
      if (storedMsisdn) {
        setMsisdn(storedMsisdn);
        setLoggedIn(true);
      }
      if (storedBal !== null) setBalance(storedBal);
      setTransactions(storedTxs);
    })();
  }, []);

  const login = useCallback(async (m: string, token: string, bal?: number) => {
    setMsisdn(m);
    setAccessToken(token);
    setLoggedIn(true);
    await storeMsisdn(m);
    if (bal !== undefined) {
      setBalance(bal);
      await storeBalance(bal);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoggedIn(false);
    setMsisdn(null);
    setAccessToken(null);
    setBalance(null);
    await clearAll();
    setTransactions([]);
  }, []);

  const addTransaction = useCallback((tx: Transaction) => {
    setTransactions((prev) => [tx, ...prev]);
  }, []);

  const updateBalance = useCallback(async (val: number) => {
    setBalance(val);
    await storeBalance(val);
  }, []);

  const reloadTransactions = useCallback(async () => {
    const txs = await getTransactions();
    setTransactions(txs);
  }, []);

  return (
    <AppContext.Provider
      value={{ loggedIn, msisdn, accessToken, balance, transactions, login, logout, addTransaction, updateBalance, reloadTransactions }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
