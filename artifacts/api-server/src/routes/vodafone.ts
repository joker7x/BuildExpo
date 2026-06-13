import { Router } from "express";

const router = Router();

const HEADERS_BASE: Record<string, string> = {
  "User-Agent": "okhttp/4.12.0",
  "x-agent-operatingsystem": "16",
  clientId: "AnaVodafoneAndroid",
  "Accept-Language": "ar",
  "x-agent-device": "Samsung SM-A165F",
  "x-agent-version": "2025.11.1",
  "x-agent-build": "1063",
  digitalId: "",
  "device-id": "b26ba335813fad21",
};

function randomUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// GET /api/vodafone/seamless
router.get("/seamless", async (req, res) => {
  try {
    const clientIp =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.socket.remoteAddress ||
      "";

    const url =
      "http://mobile.vodafone.com.eg/checkSeamless/realms/vf-realm/protocol/openid-connect/auth?client_id=cash-app";

    const response = await fetch(url, {
      headers: {
        ...HEADERS_BASE,
        Connection: "Keep-Alive",
        "Accept-Encoding": "gzip",
        "If-Modified-Since": "Thu, 02 Apr 2026 09:09:07 GMT",
        "X-Forwarded-For": clientIp,
      },
    });

    if (!response.ok) {
      res.status(response.status).json({ error: `فشل الاتصال بسيرفر فودافون (${response.status})` });
      return;
    }

    const data = await response.json();
    const raw = data.msisdn as string;
    const msisdn = raw && raw.startsWith("1") ? "0" + raw : raw;
    res.json({ seamlessToken: data.seamlessToken, msisdn });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "خطأ غير متوقع";
    req.log.error({ err }, "seamless proxy error");
    res.status(500).json({ error: message });
  }
});

// POST /api/vodafone/token
router.post("/token", async (req, res) => {
  try {
    const { seamlessToken } = req.body as { seamlessToken: string };
    if (!seamlessToken) { res.status(400).json({ error: "seamlessToken مطلوب" }); return; }

    const url = "https://mobile.vodafone.com.eg/auth/realms/vf-realm/protocol/openid-connect/token";
    const payload = new URLSearchParams({
      grant_type: "password",
      client_secret: "b86e30a8-ae29-467a-a71f-65c73f2ff5e3",
      client_id: "cash-app",
    });

    const response = await fetch(url, {
      method: "POST",
      headers: {
        ...HEADERS_BASE,
        Accept: "application/json, text/plain, */*",
        "Accept-Encoding": "gzip",
        silentLogin: "true",
        CRP: "false",
        seamlessToken,
        firstTimeLogin: "true",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: payload.toString(),
    });

    if (!response.ok) {
      res.status(response.status).json({ error: `فشل الحصول على Access Token (${response.status})` });
      return;
    }

    const data = await response.json();
    res.json({ access_token: data.access_token });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "خطأ غير متوقع";
    req.log.error({ err }, "token proxy error");
    res.status(500).json({ error: message });
  }
});

// POST /api/vodafone/order
router.post("/order", async (req, res) => {
  try {
    const { accessToken, msisdnSender, receiver, pin, selectedProduct } = req.body as {
      accessToken: string;
      msisdnSender: string;
      receiver: string;
      pin: string;
      selectedProduct: string;
    };

    if (!accessToken || !msisdnSender || !receiver || !pin || !selectedProduct) {
      res.status(400).json({ error: "بيانات ناقصة" });
      return;
    }

    const url = "https://mobile.vodafone.com.eg/services/dxl/pom/productOrder";
    const body = {
      channel: { name: "MobileApp" },
      orderItem: [
        {
          action: "insert",
          id: selectedProduct,
          product: selectedProduct,
          "@type": "CashFakkaAndMared",
          eCode: 0,
          characteristic: [
            { name: "PaymentMethod", value: "VFCash" },
            { name: "USE_EMONEY", value: "False" },
            { name: "MerchantCode", value: "" },
          ],
          relatedParty: [
            { id: msisdnSender, name: "MSISDN", role: "Subscriber" },
            { id: receiver, name: "Receiver", role: "Receiver" },
          ],
        },
      ],
      relatedParty: [{ id: pin, name: "pin", role: "Requestor" }],
      "@type": "CashFakkaAndMared",
    };

    const response = await fetch(url, {
      method: "POST",
      headers: {
        ...HEADERS_BASE,
        Accept: "application/json",
        "Accept-Encoding": "gzip",
        "api-host": "ProductOrderingManagement",
        "api-version": "v2",
        useCase: "CashFakkaAndMared",
        "Content-Type": "application/json; charset=UTF-8",
        Authorization: `Bearer ${accessToken}`,
        "X-Request-ID": randomUUID(),
        msisdn: msisdnSender,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json() as Record<string, unknown>;

    if (!response.ok) {
      res.status(response.status).json({
        error: (data.details as string) || (data.reason as string) || `فشلت العملية (${response.status})`,
      });
      return;
    }

    // Check inner error codes
    if (data.code && data.code !== "0000") {
      res.status(400).json({ error: (data.reason as string) || "فشلت العملية" });
      return;
    }
    const inner = data.json as Record<string, unknown> | undefined;
    if (inner?.code && inner.code !== "0000") {
      res.status(400).json({ error: (inner.reason as string) || "فشلت العملية" });
      return;
    }

    res.json({ success: true, raw: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "خطأ غير متوقع";
    req.log.error({ err }, "order proxy error");
    res.status(500).json({ error: message });
  }
});

export default router;
