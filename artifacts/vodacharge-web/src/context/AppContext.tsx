import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { getUserData, saveUserData, clearUserData, getTransactions, type UserData, type Transaction } from "@/lib/storage";

type AppContextType = {
  user: UserData | null;
  setUser: (u: UserData | null) => void;
  transactions: Transaction[];
  addTransaction: (tx: Transaction) => void;
  logout: () => void;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    const stored = getUserData();
    if (stored && stored.tokenExpiry > Date.now()) {
      setUserState(stored);
    }
    setTransactions(getTransactions());
  }, []);

  function setUser(u: UserData | null) {
    if (u) {
      saveUserData(u);
    } else {
      clearUserData();
    }
    setUserState(u);
  }

  function addTransaction(tx: Transaction) {
    setTransactions((prev) => {
      const updated = [tx, ...prev].slice(0, 100);
      return updated;
    });
  }

  function logout() {
    clearUserData();
    setUserState(null);
  }

  return (
    <AppContext.Provider value={{ user, setUser, transactions, addTransaction, logout }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
