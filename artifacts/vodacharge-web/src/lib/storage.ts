export type Transaction = {
  id: string;
  type: "fakka" | "mared";
  receiver: string;
  amount: number;
  label: string;
  date: string;
  success: boolean;
};

export type UserData = {
  msisdn: string;
  accessToken: string;
  tokenExpiry: number;
};

const TX_KEY = "vodacharge_transactions";
const USER_KEY = "vodacharge_user";

export function getTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(TX_KEY);
    return raw ? (JSON.parse(raw) as Transaction[]) : [];
  } catch {
    return [];
  }
}

export function saveTransaction(tx: Transaction): void {
  const txs = getTransactions();
  txs.unshift(tx);
  localStorage.setItem(TX_KEY, JSON.stringify(txs.slice(0, 100)));
}

export function getUserData(): UserData | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as UserData) : null;
  } catch {
    return null;
  }
}

export function saveUserData(data: UserData): void {
  localStorage.setItem(USER_KEY, JSON.stringify(data));
}

export function clearUserData(): void {
  localStorage.removeItem(USER_KEY);
}
