import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearAll, getBalance, getMsisdn, getTransactions,
  setBalance as storeBalance, setMsisdn as storeMsisdn,
  getSavedAccounts, saveSavedAccounts, getActiveMsisdn, setActiveMsisdn,
  Transaction, SavedAccount,
} from '@/store/storage';

interface AppState {
  loggedIn: boolean;
  msisdn: string | null;
  accessToken: string | null;
  balance: number | null;
  transactions: Transaction[];
  savedAccounts: SavedAccount[];
  login: (msisdn: string, token: string, bal?: number) => Promise<void>;
  addAccount: (msisdn: string, token: string) => Promise<void>;
  switchAccount: (msisdn: string, token: string) => Promise<void>;
  removeAccount: (msisdn: string) => Promise<void>;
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
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);

  useEffect(() => {
    (async () => {
      const [storedMsisdn, storedBal, storedTxs, storedAccounts, activeMsisdn] = await Promise.all([
        getMsisdn(),
        getBalance(),
        getTransactions(),
        getSavedAccounts(),
        getActiveMsisdn(),
      ]);
      const active = activeMsisdn ?? storedMsisdn;
      if (active) {
        setMsisdn(active);
        setLoggedIn(true);
      }
      if (storedBal !== null) setBalance(storedBal);
      setTransactions(storedTxs);
      setSavedAccounts(storedAccounts);
    })();
  }, []);

  // Add current msisdn to accounts list if not already there
  const ensureInAccounts = useCallback(async (m: string, accounts: SavedAccount[]): Promise<SavedAccount[]> => {
    const exists = accounts.find((a) => a.msisdn === m);
    if (exists) return accounts;
    const updated = [{ msisdn: m, label: m, addedAt: Date.now() }, ...accounts];
    await saveSavedAccounts(updated);
    return updated;
  }, []);

  const login = useCallback(async (m: string, token: string, bal?: number) => {
    setMsisdn(m);
    setAccessToken(token);
    setLoggedIn(true);
    await storeMsisdn(m);
    await setActiveMsisdn(m);
    setSavedAccounts((prev) => {
      const next = prev.find((a) => a.msisdn === m)
        ? prev
        : [{ msisdn: m, label: m, addedAt: Date.now() }, ...prev];
      saveSavedAccounts(next);
      return next;
    });
    if (bal !== undefined) {
      setBalance(bal);
      await storeBalance(bal);
    }
  }, []);

  // Add a new SIM account without replacing the current one
  const addAccount = useCallback(async (m: string, token: string) => {
    setSavedAccounts((prev) => {
      if (prev.find((a) => a.msisdn === m)) return prev;
      const next = [...prev, { msisdn: m, label: m, addedAt: Date.now() }];
      saveSavedAccounts(next);
      return next;
    });
    // Switch to this new account
    setMsisdn(m);
    setAccessToken(token);
    setLoggedIn(true);
    await storeMsisdn(m);
    await setActiveMsisdn(m);
  }, []);

  // Switch to an already-saved account
  const switchAccount = useCallback(async (m: string, token: string) => {
    setMsisdn(m);
    setAccessToken(token);
    setLoggedIn(true);
    await storeMsisdn(m);
    await setActiveMsisdn(m);
  }, []);

  // Remove a saved account
  const removeAccount = useCallback(async (m: string) => {
    setSavedAccounts((prev) => {
      const next = prev.filter((a) => a.msisdn !== m);
      saveSavedAccounts(next);
      return next;
    });
    // If removed account was active, switch to first remaining or logout
    if (msisdn === m) {
      setSavedAccounts((prev) => {
        const remaining = prev.filter((a) => a.msisdn !== m);
        if (remaining.length > 0) {
          const first = remaining[0];
          setMsisdn(first.msisdn);
          setActiveMsisdn(first.msisdn);
          storeMsisdn(first.msisdn);
        } else {
          setMsisdn(null);
          setAccessToken(null);
          setLoggedIn(false);
        }
        return remaining;
      });
    }
  }, [msisdn]);

  const logout = useCallback(async () => {
    setLoggedIn(false);
    setMsisdn(null);
    setAccessToken(null);
    setBalance(null);
    setSavedAccounts([]);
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
      value={{
        loggedIn, msisdn, accessToken, balance, transactions, savedAccounts,
        login, addAccount, switchAccount, removeAccount,
        logout, addTransaction, updateBalance, reloadTransactions,
      }}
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
