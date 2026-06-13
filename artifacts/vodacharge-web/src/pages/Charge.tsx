import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { getSeamlessAndMsisdn, getAccessToken, sendProductOrder, products, type ProductItem } from "@/lib/api";
import { saveTransaction, saveUserData } from "@/lib/storage";

type Step = "init" | "login" | "type" | "product" | "form" | "sending" | "done" | "error";

export default function Charge() {
  const { user, setUser, addTransaction } = useApp();
  const [step, setStep] = useState<Step>(user ? "type" : "init");
  const [chargeType, setChargeType] = useState<"fakka" | "mared">("fakka");
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [receiver, setReceiver] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");

  async function handleSeamlessLogin() {
    setLoading(true);
    setError("");
    try {
      const { seamlessToken, msisdn } = await getSeamlessAndMsisdn();
      const accessToken = await getAccessToken(seamlessToken);
      const userData = { msisdn, accessToken, tokenExpiry: Date.now() + 55 * 60 * 1000 };
      saveUserData(userData);
      setUser(userData);
      setStep("type");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "فشل الاتصال");
      setStep("error");
    } finally {
      setLoading(false);
    }
  }

  async function handleSend() {
    if (!user || !selectedProduct) return;
    if (!receiver.match(/^01[0-9]{9}$/)) {
      setError("رقم الموبايل غير صحيح");
      return;
    }
    if (!pin || pin.length < 4) {
      setError("PIN غير صحيح");
      return;
    }
    setStep("sending");
    setError("");
    try {
      await sendProductOrder(user.accessToken, user.msisdn, receiver, pin, selectedProduct.id);
      const tx = {
        id: Date.now().toString(),
        type: chargeType,
        receiver,
        amount: selectedProduct.amount,
        label: selectedProduct.lbl,
        date: new Date().toISOString(),
        success: true,
      };
      saveTransaction(tx);
      addTransaction(tx);
      setDoneMsg(`تم شحن ${selectedProduct.lbl} إلى ${receiver} بنجاح ✓`);
      setStep("done");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "فشلت العملية";
      const tx = {
        id: Date.now().toString(),
        type: chargeType,
        receiver,
        amount: selectedProduct.amount,
        label: selectedProduct.lbl,
        date: new Date().toISOString(),
        success: false,
      };
      saveTransaction(tx);
      addTransaction(tx);
      setError(msg);
      setStep("error");
    }
  }

  function reset() {
    setStep(user ? "type" : "init");
    setSelectedProduct(null);
    setReceiver("");
    setPin("");
    setError("");
    setDoneMsg("");
  }

  const productList = products[chargeType];

  return (
    <div style={{ minHeight: "100vh", background: "#080006", paddingBottom: 80 }}>
      <div style={{ background: "#130010", padding: "16px 20px", borderBottom: "1px solid #2a0025" }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>شحن فكة وماريد</div>
      </div>

      <div style={{ padding: "20px 16px" }}>

        {/* INIT */}
        {step === "init" && (
          <div style={{ textAlign: "center", paddingTop: 40 }}>
            <div style={{ fontSize: 64, marginBottom: 20 }}>⚡</div>
            <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 8 }}>ابدأ الشحن</div>
            <div style={{ color: "#a08090", fontSize: 14, marginBottom: 32, lineHeight: 1.8 }}>
              يتطلب التطبيق الاتصال بداتا فودافون<br />للتسجيل التلقائي
            </div>
            <button
              onClick={handleSeamlessLogin}
              disabled={loading}
              style={{ background: "#E30613", color: "#fff", border: "none", borderRadius: 14, padding: "16px 40px", fontWeight: 700, fontSize: 16, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, fontFamily: "Cairo, sans-serif" }}
            >
              {loading ? "جارٍ التسجيل..." : "تسجيل الدخول تلقائياً"}
            </button>
          </div>
        )}

        {/* TYPE SELECTION */}
        {step === "type" && (
          <div>
            {user && (
              <div style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 12, padding: "12px 16px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: "#a08090", fontSize: 13 }}>مسجّل كـ</span>
                <span style={{ fontWeight: 700, color: "#00E676" }}>{user.msisdn}</span>
              </div>
            )}
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>اختر نوع الشحن</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {[
                { key: "fakka" as const, label: "فكة", desc: "Fakka — وحدات عادية", icon: "⚡", color: "#E30613" },
                { key: "mared" as const, label: "ماريد", desc: "Mared — باقات ماريد", icon: "📶", color: "#7c4dff" },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => { setChargeType(t.key); setStep("product"); }}
                  style={{ background: "#1a0018", border: `2px solid ${t.color}40`, borderRadius: 16, padding: "24px 16px", cursor: "pointer", textAlign: "center", fontFamily: "Cairo, sans-serif" }}
                >
                  <div style={{ background: `${t.color}20`, borderRadius: 12, width: 56, height: 56, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, margin: "0 auto 12px" }}>{t.icon}</div>
                  <div style={{ fontWeight: 800, fontSize: 18, color: "#fff" }}>{t.label}</div>
                  <div style={{ fontSize: 12, color: "#a08090", marginTop: 4 }}>{t.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PRODUCT SELECTION */}
        {step === "product" && (
          <div>
            <button onClick={() => setStep("type")} style={{ background: "transparent", border: "none", color: "#a08090", fontSize: 14, cursor: "pointer", marginBottom: 16, fontFamily: "Cairo, sans-serif", display: "flex", alignItems: "center", gap: 4 }}>
              ← رجوع
            </button>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>
              اختر كارت {chargeType === "fakka" ? "فكة" : "ماريد"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {productList.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { setSelectedProduct(p); setStep("form"); }}
                  style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: "16px 12px", cursor: "pointer", textAlign: "center", fontFamily: "Cairo, sans-serif" }}
                >
                  <div style={{ fontWeight: 800, fontSize: 22, color: chargeType === "fakka" ? "#E30613" : "#7c4dff" }}>{p.tag}</div>
                  <div style={{ fontSize: 12, color: "#a08090", marginTop: 4 }}>{p.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FORM */}
        {step === "form" && selectedProduct && (
          <div>
            <button onClick={() => setStep("product")} style={{ background: "transparent", border: "none", color: "#a08090", fontSize: 14, cursor: "pointer", marginBottom: 16, fontFamily: "Cairo, sans-serif" }}>
              ← رجوع
            </button>
            <div style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: 16, marginBottom: 20, textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: chargeType === "fakka" ? "#E30613" : "#7c4dff" }}>{selectedProduct.tag}</div>
              <div style={{ color: "#a08090", fontSize: 13 }}>{selectedProduct.lbl}</div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", color: "#a08090", fontSize: 13, marginBottom: 6 }}>رقم المستقبل</label>
              <input
                type="tel"
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                placeholder="01xxxxxxxxx"
                maxLength={11}
                style={{ width: "100%", background: "#1a0018", border: "1px solid #2a0025", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 16, outline: "none", fontFamily: "Cairo, sans-serif", textAlign: "center" }}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", color: "#a08090", fontSize: 13, marginBottom: 6 }}>PIN فودافون كاش</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                maxLength={6}
                style={{ width: "100%", background: "#1a0018", border: "1px solid #2a0025", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 20, outline: "none", fontFamily: "Cairo, sans-serif", textAlign: "center", letterSpacing: 6 }}
              />
            </div>

            {error && (
              <div style={{ background: "#E3061320", border: "1px solid #E30613", borderRadius: 10, padding: "10px 14px", color: "#E30613", fontSize: 13, marginBottom: 16, textAlign: "center" }}>
                {error}
              </div>
            )}

            <button
              onClick={handleSend}
              style={{ width: "100%", background: "#E30613", color: "#fff", border: "none", borderRadius: 14, padding: "16px", fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}
            >
              إرسال الشحن ⚡
            </button>
          </div>
        )}

        {/* SENDING */}
        {step === "sending" && (
          <div style={{ textAlign: "center", paddingTop: 80 }}>
            <div style={{ fontSize: 64, marginBottom: 20, animation: "pulse 1s infinite" }}>⚡</div>
            <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 8 }}>جارٍ الإرسال...</div>
            <div style={{ color: "#a08090", fontSize: 14 }}>يرجى الانتظار</div>
          </div>
        )}

        {/* DONE */}
        {step === "done" && (
          <div style={{ textAlign: "center", paddingTop: 60 }}>
            <div style={{ fontSize: 72, marginBottom: 20 }}>✅</div>
            <div style={{ fontWeight: 800, fontSize: 20, color: "#00E676", marginBottom: 12 }}>تمت العملية بنجاح!</div>
            <div style={{ color: "#a08090", fontSize: 14, marginBottom: 32, lineHeight: 1.8 }}>{doneMsg}</div>
            <button
              onClick={reset}
              style={{ background: "#E30613", color: "#fff", border: "none", borderRadius: 14, padding: "14px 40px", fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}
            >
              شحن مرة أخرى
            </button>
          </div>
        )}

        {/* ERROR */}
        {step === "error" && (
          <div style={{ textAlign: "center", paddingTop: 60 }}>
            <div style={{ fontSize: 72, marginBottom: 20 }}>❌</div>
            <div style={{ fontWeight: 800, fontSize: 20, color: "#E30613", marginBottom: 12 }}>فشلت العملية</div>
            <div style={{ background: "#E3061315", border: "1px solid #E30613", borderRadius: 12, padding: "14px 16px", color: "#E30613", fontSize: 14, marginBottom: 32, lineHeight: 1.8 }}>
              {error}
            </div>
            <button
              onClick={reset}
              style={{ background: "#1a0018", color: "#fff", border: "1px solid #2a0025", borderRadius: 14, padding: "14px 40px", fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}
            >
              حاول مرة أخرى
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
