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

  // generate random request ID each call
  const requestId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...HEADERS_BASE,
      Accept: 'application/json',
      'Accept-Encoding': 'gzip',
      'api-host': 'ProductOrderingManagement',
      'api-version': 'v2',
      useCase: 'CashFakkaAndMared',
      'Content-Type': 'application/json; charset=UTF-8',
      Authorization: `Bearer ${accessToken}`,
      'X-Request-ID': requestId,
      msisdn: msisdnSender,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error((data as any).details || (data as any).reason || `فشلت العملية (${response.status})`);
  }
  if ((data as any).code && (data as any).code !== '0000') {
    throw new Error((data as any).reason || 'فشلت العملية');
  }
  if ((data as any).json && (data as any).json.code && (data as any).json.code !== '0000') {
    throw new Error((data as any).json.reason || 'فشلت العملية');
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
    { id: 'Fakka_2.5_Unite',     name: 'وحدات عادية',  tag: '٢.٥ ج',       price: '2.5',   lbl: 'فكة ٢.٥ ج',       amount: 2.5  },
    { id: 'Fakka_4.25_Unite',    name: 'وحدات عادية',  tag: '٤.٢٥ ج',      price: '4.25',  lbl: 'فكة ٤.٢٥ ج',      amount: 4.25 },
    { id: 'Fakka_5_Unite',       name: 'وحدات عادية',  tag: '٥ ج',          price: '5',     lbl: 'فكة ٥ ج',          amount: 5    },
    { id: 'Fakka_6_NewUnite',    name: 'وحدات جديدة', tag: '٦ ج',          price: '6',     lbl: 'فكة ٦ ج جديدة',   amount: 6    },
    { id: 'Fakka_7_Unite',       name: 'وحدات عادية',  tag: '٧ ج',          price: '7',     lbl: 'فكة ٧ ج',          amount: 7    },
    { id: 'Fakka_9_Unite',       name: 'وحدات عادية',  tag: '٩ ج',          price: '9',     lbl: 'فكة ٩ ج',          amount: 9    },
    { id: 'Fakka_10_Unite',      name: 'وحدات عادية',  tag: '١٠ ج',         price: '10',    lbl: 'فكة ١٠ ج',         amount: 10   },
    { id: 'Fakka_10_NewUnite',   name: 'وحدات جديدة', tag: '١٠ ج',         price: '10',    lbl: 'فكة ١٠ ج جديدة',  amount: 10   },
    { id: 'Fakka_10.5_Unite',    name: 'وحدات عادية',  tag: '١٠.٥ ج',      price: '10.5',  lbl: 'فكة ١٠.٥ ج',      amount: 10.5 },
    { id: 'Fakka_11.5_Unite',    name: 'وحدات عادية',  tag: '١١.٥ ج',      price: '11.5',  lbl: 'فكة ١١.٥ ج',      amount: 11.5 },
    { id: 'Fakka_12_Unite',      name: 'وحدات عادية',  tag: '١٢ ج',         price: '12',    lbl: 'فكة ١٢ ج',         amount: 12   },
    { id: 'Fakka_12.5_Unite',    name: 'وحدات عادية',  tag: '١٢.٥ ج',      price: '12.5',  lbl: 'فكة ١٢.٥ ج',      amount: 12.5 },
    { id: 'Fakka_13_Unite',      name: 'وحدات عادية',  tag: '١٣ ج',         price: '13',    lbl: 'فكة ١٣ ج',         amount: 13   },
    { id: 'Fakka_13.5_Unite',    name: 'وحدات عادية',  tag: '١٣.٥ ج',      price: '13.5',  lbl: 'فكة ١٣.٥ ج',      amount: 13.5 },
    { id: 'Fakka_15_Unite',      name: 'وحدات عادية',  tag: '١٥ ج',         price: '15',    lbl: 'فكة ١٥ ج',         amount: 15   },
    { id: 'Fakka_15_NewUnite',   name: 'وحدات جديدة', tag: '١٥ ج',         price: '15',    lbl: 'فكة ١٥ ج جديدة',  amount: 15   },
    { id: 'Fakka_15.5_Unite',    name: 'وحدات عادية',  tag: '١٥.٥ ج',      price: '15.5',  lbl: 'فكة ١٥.٥ ج',      amount: 15.5 },
    { id: 'Fakka_16.5_Unite',    name: 'وحدات عادية',  tag: '١٦.٥ ج',      price: '16.5',  lbl: 'فكة ١٦.٥ ج',      amount: 16.5 },
    { id: 'Fakka_17.5_Unite',    name: 'وحدات عادية',  tag: '١٧.٥ ج',      price: '17.5',  lbl: 'فكة ١٧.٥ ج',      amount: 17.5 },
    { id: 'Fakka_19.5_NewUnite', name: 'وحدات جديدة', tag: '١٩.٥ ج',      price: '19.5',  lbl: 'فكة ١٩.٥ ج جديدة', amount: 19.5 },
    { id: 'Fakka_20_Unite',      name: 'وحدات عادية',  tag: '٢٠ ج',         price: '20',    lbl: 'فكة ٢٠ ج',         amount: 20   },
    { id: 'Fakka_26_Unite',      name: 'وحدات عادية',  tag: '٢٦ ج',         price: '26',    lbl: 'فكة ٢٦ ج',         amount: 26   },
  ],
  mared: [
    { id: 'Mared_10_Minuts', name: 'دقائق ماريد',  tag: '١٠ ج', price: '10', lbl: 'ماريد دقائق ١٠ ج', amount: 10 },
    { id: 'Mared_10_Flexs',  name: 'فليكس ماريد', tag: '١٠ ج', price: '10', lbl: 'ماريد فليكس ١٠ ج', amount: 10 },
    { id: 'Mared_10_Social', name: 'سوشيال ماريد', tag: '١٠ ج', price: '10', lbl: 'ماريد سوشيال ١٠ ج', amount: 10 },
  ],
};
