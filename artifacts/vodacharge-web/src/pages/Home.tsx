import { useApp } from "@/context/AppContext";
import { Link } from "wouter";

export default function Home() {
  const { user, transactions } = useApp();
  const lastTxs = transactions.slice(0, 3);

  return (
    <div style={{ minHeight: "100vh", background: "#080006", paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: "#130010", padding: "16px 20px", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid #2a0025" }}>
        <div style={{ background: "#E30613", borderRadius: 10, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>⚡</div>
        <span style={{ fontSize: 20, fontWeight: 800 }}>
          <span style={{ color: "#fff" }}>Voda</span>
          <span style={{ color: "#E30613" }}>Charge</span>
        </span>
      </div>

      <div style={{ padding: "20px 16px" }}>
        {/* Balance Card */}
        <div style={{ background: "linear-gradient(135deg, #1a0018 0%, #2a0025 100%)", borderRadius: 16, padding: 20, marginBottom: 24, border: "1px solid #3a0035" }}>
          <div style={{ textAlign: "left", fontSize: 13, color: "#a08090", marginBottom: 8 }}>رصيد فودافون كاش</div>
          {user ? (
            <div>
              <div style={{ fontSize: 32, fontWeight: 800, color: "#fff" }}>—</div>
              <div style={{ fontSize: 13, color: "#a08090", marginTop: 4 }}>{user.msisdn}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <span style={{ background: "#00E67620", border: "1px solid #00E676", color: "#00E676", padding: "3px 10px", borderRadius: 20, fontSize: 12 }}>● متصل</span>
                <span style={{ background: "#E3061320", border: "1px solid #E30613", color: "#E30613", padding: "3px 10px", borderRadius: 20, fontSize: 12 }}>مباشر</span>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 14, color: "#a08090", marginBottom: 12 }}>سجّل الدخول لعرض رصيدك</div>
              <div style={{ display: "flex", gap: 8 }}>
                <span style={{ background: "#3a0035", color: "#a08090", padding: "3px 10px", borderRadius: 20, fontSize: 12 }}>● غير متصل</span>
              </div>
            </div>
          )}
        </div>

        {/* Quick Access */}
        <div style={{ textAlign: "left", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>وصول سريع</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
          <Link href="/charge">
            <div style={{ background: "#1a0018", border: "1px solid #3a0035", borderRadius: 14, padding: 20, cursor: "pointer", textAlign: "center" }}>
              <div style={{ background: "#E30613", borderRadius: 12, width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, margin: "0 auto 10px" }}>⚡</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>شحن فكة</div>
              <div style={{ fontSize: 12, color: "#a08090" }}>Fakka & Mared</div>
            </div>
          </Link>
          <Link href="/history">
            <div style={{ background: "#1a0018", border: "1px solid #3a0035", borderRadius: 14, padding: 20, cursor: "pointer", textAlign: "center" }}>
              <div style={{ background: "#1a3050", borderRadius: 12, width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, margin: "0 auto 10px" }}>🕐</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>السجل</div>
              <div style={{ fontSize: 12, color: "#a08090" }}>آخر العمليات</div>
            </div>
          </Link>
        </div>

        {/* Recent Transactions */}
        <div style={{ textAlign: "left", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>آخر المعاملات</div>
        {lastTxs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: "#a08090" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🧾</div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>لا توجد معاملات بعد</div>
            <div style={{ fontSize: 13 }}>ابدأ بشحن فكة أو ماريد</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {lastTxs.map((tx) => (
              <div key={tx.id} style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{tx.label}</div>
                  <div style={{ fontSize: 12, color: "#a08090" }}>{tx.receiver}</div>
                </div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ color: tx.success ? "#00E676" : "#E30613", fontWeight: 700 }}>{tx.amount} ج</div>
                  <div style={{ fontSize: 11, color: "#a08090" }}>{new Date(tx.date).toLocaleDateString("ar-EG")}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
