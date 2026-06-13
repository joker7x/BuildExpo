const HEADERS_BASE: Record<string, string> = {
  'User-Agent': 'okhttp/4.12.0',
  'x-agent-operatingsystem': '16',
  'clientId': 'AnaVodafoneAndroid',
  'Accept-Language': 'ar',
  'x-agent-device': 'Samsung SM-A165F',
  'x-agent-version': '2025.11.1',
  'x-agent-build': '1063',
  'digitalId': '',
  'device-id': 'b26ba335813fad21',
};

export const getSeamlessAndMsisdn = async (): Promise<{ seamlessToken: string; msisdn: string }> => {
  const url =
    'http://mobile.vodafone.com.eg/checkSeamless/realms/vf-realm/protocol/openid-connect/auth?client_id=cash-app';
  const response = await fetch(url, {
    headers: {
      ...HEADERS_BASE,
      Connection: 'Keep-Alive',
      'Accept-Encoding': 'gzip',
      'If-Modified-Since': 'Thu, 02 Apr 2026 09:09:07 GMT',
    },
  });
  if (!response.ok) {
    throw new Error(`فشل الاتصال بسيرفر فودافون (${response.status})`);
  }
  const data = await response.json();
  const raw = data.msisdn as string;
  const msisdn = raw && raw.startsWith('1') ? '0' + raw : raw;
  return { seamlessToken: data.seamlessToken, msisdn };
};

export const getAccessToken = async (seamlessToken: string): Promise<string> => {
  const url =
    'https://mobile.vodafone.com.eg/auth/realms/vf-realm/protocol/openid-connect/token';
  const payload = new URLSearchParams({
    grant_type: 'password',
    client_secret: 'b86e30a8-ae29-467a-a71f-65c73f2ff5e3',
    client_id: 'cash-app',
  });
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...HEADERS_BASE,
      Accept: 'application/json, text/plain, */*',
      'Accept-Encoding': 'gzip',
      silentLogin: 'true',
      CRP: 'false',
      seamlessToken,
      firstTimeLogin: 'true',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: payload.toString(),
  });
  if (!response.ok) {
    throw new Error(`فشل الحصول على Access Token (${response.status})`);
  }
  const data = await response.json();
  return data.access_token as string;
};

export const sendProductOrder = async (
  accessToken: string,
  msisdnSender: string,
  receiver: string,
  pin: string,
  selectedProduct: string,
): Promise<{ success: boolean; raw?: unknown }> => {
  const url = 'https://mobile.vodafone.com.eg/services/dxl/pom/productOrder';
  const body = {
    channel: { name: 'MobileApp' },
    orderItem: [
      {
        action: 'insert',
        id: selectedProduct,
        product: selectedProduct,
        '@type': 'CashFakkaAndMared',
        eCode: 0,
        characteristic: [
          { name: 'PaymentMethod', value: 'VFCash' },
          { name: 'USE_EMONEY', value: 'False' },
          { name: 'MerchantCode', value: '' },
        ],
        relatedParty: [
          { id: msisdnSender, name: 'MSISDN', role: 'Subscriber' },
          { id: receiver, name: 'Receiver', role: 'Receiver' },
        ],
      },
    ],
    relatedParty: [{ id: pin, name: 'pin', role: 'Requestor' }],
    '@type': 'CashFakkaAndMared',
  };
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...HEADERS_BASE,
      Accept: 'application/json',
      'Accept-Encoding': 'gzip',
      'api-host': 'ProductOrderingManagement',
      useCase: 'CashFakkaAndMared',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'x-request-id': 'bb81cbe5-0c77-4673-945e-d2c0de90007a',
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.details || data.reason || 'فشلت عملية الشراء');
  }
  if (data.json && data.json.code && data.json.code !== '0000') {
    throw new Error(data.json.reason || 'فشلت عملية الشراء');
  }
  return { success: true, raw: data };
};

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
    { id: 'Fakka_2.5_Unite', name: 'كارت فكة — وحدات عادية', tag: '٢.٥ ج', price: '2.5', lbl: 'فكة ٢.٥ ج', amount: 2.5 },
    { id: 'Fakka_4.25_Unite', name: 'كارت فكة — وحدات عادية', tag: '٤.٢٥ ج', price: '4.25', lbl: 'فكة ٤.٢٥ ج', amount: 4.25 },
    { id: 'Fakka_5_Unite', name: 'كارت فكة — وحدات عادية', tag: '٥ ج', price: '5', lbl: 'فكة ٥ ج', amount: 5 },
    { id: 'Fakka_6_NewUnite', name: 'كارت فكة — وحدات جديدة', tag: '٦ ج جديدة', price: '6', lbl: 'فكة ٦ ج جديدة', amount: 6 },
    { id: 'Fakka_7_Unite', name: 'كارت فكة — وحدات عادية', tag: '٧ ج', price: '7', lbl: 'فكة ٧ ج', amount: 7 },
    { id: 'Fakka_9_Unite', name: 'كارت فكة — وحدات عادية', tag: '٩ ج', price: '9', lbl: 'فكة ٩ ج', amount: 9 },
    { id: 'Fakka_10_Unite', name: 'كارت فكة — وحدات عادية', tag: '١٠ ج', price: '10', lbl: 'فكة ١٠ ج', amount: 10 },
    { id: 'Fakka_10_NewUnite', name: 'كارت فكة — وحدات جديدة', tag: '١٠ ج جديدة', price: '10', lbl: 'فكة ١٠ ج جديدة', amount: 10 },
    { id: 'Fakka_10.5_Unite', name: 'كارت فكة — وحدات عادية', tag: '١٠.٥ ج', price: '10.5', lbl: 'فكة ١٠.٥ ج', amount: 10.5 },
    { id: 'Fakka_11.5_Unite', name: 'كارت فكة — وحدات عادية', tag: '١١.٥ ج', price: '11.5', lbl: 'فكة ١١.٥ ج', amount: 11.5 },
    { id: 'Fakka_12_Unite', name: 'كارت فكة — وحدات عادية', tag: '١٢ ج', price: '12', lbl: 'فكة ١٢ ج', amount: 12 },
    { id: 'Fakka_13_Unite', name: 'كارت فكة — وحدات عادية', tag: '١٣ ج', price: '13', lbl: 'فكة ١٣ ج', amount: 13 },
    { id: 'Fakka_14_Unite', name: 'كارت فكة — وحدات عادية', tag: '١٤ ج', price: '14', lbl: 'فكة ١٤ ج', amount: 14 },
    { id: 'Fakka_15_Unite', name: 'كارت فكة — وحدات عادية', tag: '١٥ ج', price: '15', lbl: 'فكة ١٥ ج', amount: 15 },
    { id: 'Fakka_20_Unite', name: 'كارت فكة — وحدات عادية', tag: '٢٠ ج', price: '20', lbl: 'فكة ٢٠ ج', amount: 20 },
    { id: 'Fakka_25_Unite', name: 'كارت فكة — وحدات عادية', tag: '٢٥ ج', price: '25', lbl: 'فكة ٢٥ ج', amount: 25 },
    { id: 'Fakka_30_Unite', name: 'كارت فكة — وحدات عادية', tag: '٣٠ ج', price: '30', lbl: 'فكة ٣٠ ج', amount: 30 },
    { id: 'Fakka_50_Unite', name: 'كارت فكة — وحدات عادية', tag: '٥٠ ج', price: '50', lbl: 'فكة ٥٠ ج', amount: 50 },
  ],
  mared: [
    { id: 'Mared_5_Unite', name: 'كارت ماريد', tag: '٥ ج', price: '5', lbl: 'ماريد ٥ ج', amount: 5 },
    { id: 'Mared_7_Unite', name: 'كارت ماريد', tag: '٧ ج', price: '7', lbl: 'ماريد ٧ ج', amount: 7 },
    { id: 'Mared_10_Unite', name: 'كارت ماريد', tag: '١٠ ج', price: '10', lbl: 'ماريد ١٠ ج', amount: 10 },
    { id: 'Mared_15_Unite', name: 'كارت ماريد', tag: '١٥ ج', price: '15', lbl: 'ماريد ١٥ ج', amount: 15 },
    { id: 'Mared_20_Unite', name: 'كارت ماريد', tag: '٢٠ ج', price: '20', lbl: 'ماريد ٢٠ ج', amount: 20 },
    { id: 'Mared_25_Unite', name: 'كارت ماريد', tag: '٢٥ ج', price: '25', lbl: 'ماريد ٢٥ ج', amount: 25 },
    { id: 'Mared_30_Unite', name: 'كارت ماريد', tag: '٣٠ ج', price: '30', lbl: 'ماريد ٣٠ ج', amount: 30 },
    { id: 'Mared_50_Unite', name: 'كارت ماريد', tag: '٥٠ ج', price: '50', lbl: 'ماريد ٥٠ ج', amount: 50 },
    { id: 'Mared_100_Unite', name: 'كارت ماريد', tag: '١٠٠ ج', price: '100', lbl: 'ماريد ١٠٠ ج', amount: 100 },
  ],
};
