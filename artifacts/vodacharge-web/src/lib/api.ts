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
    { id: "Fakka_2.5_Unite",     name: "وحدات عادية",  tag: "٢.٥ ج",   price: "2.5",   lbl: "فكة ٢.٥ ج",        amount: 2.5  },
    { id: "Fakka_4.25_Unite",    name: "وحدات عادية",  tag: "٤.٢٥ ج",  price: "4.25",  lbl: "فكة ٤.٢٥ ج",       amount: 4.25 },
    { id: "Fakka_5_Unite",       name: "وحدات عادية",  tag: "٥ ج",      price: "5",     lbl: "فكة ٥ ج",           amount: 5    },
    { id: "Fakka_6_NewUnite",    name: "وحدات جديدة", tag: "٦ ج",      price: "6",     lbl: "فكة ٦ ج جديدة",    amount: 6    },
    { id: "Fakka_7_Unite",       name: "وحدات عادية",  tag: "٧ ج",      price: "7",     lbl: "فكة ٧ ج",           amount: 7    },
    { id: "Fakka_9_Unite",       name: "وحدات عادية",  tag: "٩ ج",      price: "9",     lbl: "فكة ٩ ج",           amount: 9    },
    { id: "Fakka_10_Unite",      name: "وحدات عادية",  tag: "١٠ ج",     price: "10",    lbl: "فكة ١٠ ج",          amount: 10   },
    { id: "Fakka_10_NewUnite",   name: "وحدات جديدة", tag: "١٠ ج",     price: "10",    lbl: "فكة ١٠ ج جديدة",   amount: 10   },
    { id: "Fakka_10.5_Unite",    name: "وحدات عادية",  tag: "١٠.٥ ج",  price: "10.5",  lbl: "فكة ١٠.٥ ج",       amount: 10.5 },
    { id: "Fakka_11.5_Unite",    name: "وحدات عادية",  tag: "١١.٥ ج",  price: "11.5",  lbl: "فكة ١١.٥ ج",       amount: 11.5 },
    { id: "Fakka_12_Unite",      name: "وحدات عادية",  tag: "١٢ ج",     price: "12",    lbl: "فكة ١٢ ج",          amount: 12   },
    { id: "Fakka_12.5_Unite",    name: "وحدات عادية",  tag: "١٢.٥ ج",  price: "12.5",  lbl: "فكة ١٢.٥ ج",       amount: 12.5 },
    { id: "Fakka_13_Unite",      name: "وحدات عادية",  tag: "١٣ ج",     price: "13",    lbl: "فكة ١٣ ج",          amount: 13   },
    { id: "Fakka_13.5_Unite",    name: "وحدات عادية",  tag: "١٣.٥ ج",  price: "13.5",  lbl: "فكة ١٣.٥ ج",       amount: 13.5 },
    { id: "Fakka_15_Unite",      name: "وحدات عادية",  tag: "١٥ ج",     price: "15",    lbl: "فكة ١٥ ج",          amount: 15   },
    { id: "Fakka_15_NewUnite",   name: "وحدات جديدة", tag: "١٥ ج",     price: "15",    lbl: "فكة ١٥ ج جديدة",   amount: 15   },
    { id: "Fakka_15.5_Unite",    name: "وحدات عادية",  tag: "١٥.٥ ج",  price: "15.5",  lbl: "فكة ١٥.٥ ج",       amount: 15.5 },
    { id: "Fakka_16.5_Unite",    name: "وحدات عادية",  tag: "١٦.٥ ج",  price: "16.5",  lbl: "فكة ١٦.٥ ج",       amount: 16.5 },
    { id: "Fakka_17.5_Unite",    name: "وحدات عادية",  tag: "١٧.٥ ج",  price: "17.5",  lbl: "فكة ١٧.٥ ج",       amount: 17.5 },
    { id: "Fakka_19.5_NewUnite", name: "وحدات جديدة", tag: "١٩.٥ ج",  price: "19.5",  lbl: "فكة ١٩.٥ ج جديدة", amount: 19.5 },
    { id: "Fakka_20_Unite",      name: "وحدات عادية",  tag: "٢٠ ج",     price: "20",    lbl: "فكة ٢٠ ج",          amount: 20   },
    { id: "Fakka_26_Unite",      name: "وحدات عادية",  tag: "٢٦ ج",     price: "26",    lbl: "فكة ٢٦ ج",          amount: 26   },
  ],
  mared: [
    { id: "Mared_10_Minuts", name: "دقائق ماريد",  tag: "١٠ ج", price: "10", lbl: "ماريد دقائق ١٠ ج",  amount: 10 },
    { id: "Mared_10_Flexs",  name: "فليكس ماريد", tag: "١٠ ج", price: "10", lbl: "ماريد فليكس ١٠ ج",  amount: 10 },
    { id: "Mared_10_Social", name: "سوشيال ماريد", tag: "١٠ ج", price: "10", lbl: "ماريد سوشيال ١٠ ج", amount: 10 },
  ],
};
