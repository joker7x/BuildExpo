const BASE = "/api/vodafone";

export async function getSeamlessAndMsisdn(): Promise<{
  seamlessToken: string;
  msisdn: string;
}> {
  const res = await fetch(`${BASE}/seamless`);
  const data = await res.json() as { error?: string; seamlessToken: string; msisdn: string };
  if (!res.ok) throw new Error(data.error || "فشل الاتصال بفودافون");
  return { seamlessToken: data.seamlessToken, msisdn: data.msisdn };
}

export async function getAccessToken(seamlessToken: string): Promise<string> {
  const res = await fetch(`${BASE}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ seamlessToken }),
  });
  const data = await res.json() as { error?: string; access_token: string };
  if (!res.ok) throw new Error(data.error || "فشل الحصول على Access Token");
  return data.access_token;
}

export async function sendProductOrder(
  accessToken: string,
  msisdnSender: string,
  receiver: string,
  pin: string,
  selectedProduct: string
): Promise<{ success: boolean }> {
  const res = await fetch(`${BASE}/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken, msisdnSender, receiver, pin, selectedProduct }),
  });
  const data = await res.json() as { error?: string; success: boolean };
  if (!res.ok) throw new Error(data.error || "فشلت العملية");
  return { success: true };
}

export type ProductItem = {
  id: string;
  name: string;
  tag: string;
  price: string;
  lbl: string;
  amount: number;
};

export const products: { fakka: ProductItem[]; mared: ProductItem[] } = {
  fakka: [
    { id: "Fakka_2.5_Unite", name: "وحدات عادية", tag: "٢.٥ ج", price: "2.5", lbl: "فكة ٢.٥ ج", amount: 2.5 },
    { id: "Fakka_4.25_Unite", name: "وحدات عادية", tag: "٤.٢٥ ج", price: "4.25", lbl: "فكة ٤.٢٥ ج", amount: 4.25 },
    { id: "Fakka_5_Unite", name: "وحدات عادية", tag: "٥ ج", price: "5", lbl: "فكة ٥ ج", amount: 5 },
    { id: "Fakka_6_NewUnite", name: "وحدات جديدة", tag: "٦ ج جديدة", price: "6", lbl: "فكة ٦ ج جديدة", amount: 6 },
    { id: "Fakka_7_Unite", name: "وحدات عادية", tag: "٧ ج", price: "7", lbl: "فكة ٧ ج", amount: 7 },
    { id: "Fakka_9_Unite", name: "وحدات عادية", tag: "٩ ج", price: "9", lbl: "فكة ٩ ج", amount: 9 },
    { id: "Fakka_10_Unite", name: "وحدات عادية", tag: "١٠ ج", price: "10", lbl: "فكة ١٠ ج", amount: 10 },
    { id: "Fakka_10_NewUnite", name: "وحدات جديدة", tag: "١٠ ج جديدة", price: "10", lbl: "فكة ١٠ ج جديدة", amount: 10 },
    { id: "Fakka_15_Unite", name: "وحدات عادية", tag: "١٥ ج", price: "15", lbl: "فكة ١٥ ج", amount: 15 },
    { id: "Fakka_20_Unite", name: "وحدات عادية", tag: "٢٠ ج", price: "20", lbl: "فكة ٢٠ ج", amount: 20 },
    { id: "Fakka_25_Unite", name: "وحدات عادية", tag: "٢٥ ج", price: "25", lbl: "فكة ٢٥ ج", amount: 25 },
    { id: "Fakka_30_Unite", name: "وحدات عادية", tag: "٣٠ ج", price: "30", lbl: "فكة ٣٠ ج", amount: 30 },
    { id: "Fakka_50_Unite", name: "وحدات عادية", tag: "٥٠ ج", price: "50", lbl: "فكة ٥٠ ج", amount: 50 },
  ],
  mared: [
    { id: "Mared_5_Unite", name: "ماريد", tag: "٥ ج", price: "5", lbl: "ماريد ٥ ج", amount: 5 },
    { id: "Mared_7_Unite", name: "ماريد", tag: "٧ ج", price: "7", lbl: "ماريد ٧ ج", amount: 7 },
    { id: "Mared_10_Unite", name: "ماريد", tag: "١٠ ج", price: "10", lbl: "ماريد ١٠ ج", amount: 10 },
    { id: "Mared_15_Unite", name: "ماريد", tag: "١٥ ج", price: "15", lbl: "ماريد ١٥ ج", amount: 15 },
    { id: "Mared_20_Unite", name: "ماريد", tag: "٢٠ ج", price: "20", lbl: "ماريد ٢٠ ج", amount: 20 },
    { id: "Mared_25_Unite", name: "ماريد", tag: "٢٥ ج", price: "25", lbl: "ماريد ٢٥ ج", amount: 25 },
    { id: "Mared_30_Unite", name: "ماريد", tag: "٣٠ ج", price: "30", lbl: "ماريد ٣٠ ج", amount: 30 },
    { id: "Mared_50_Unite", name: "ماريد", tag: "٥٠ ج", price: "50", lbl: "ماريد ٥٠ ج", amount: 50 },
    { id: "Mared_100_Unite", name: "ماريد", tag: "١٠٠ ج", price: "100", lbl: "ماريد ١٠٠ ج", amount: 100 },
  ],
};
