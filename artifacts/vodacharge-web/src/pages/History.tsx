import { useApp } from "@/context/AppContext";

export default function History() {
  const { transactions } = useApp();
  const total = transactions.reduce((s, t) => s + (t.success ? t.amount : 0), 0);
  const fakka = transactions.filter((t) => t.type === "fakka" && t.success).length;
  const mared = transactions.filter((t) => t.type === "mared" && t.success).length;

  return (
    <div style={{ minHeight: "100vh", background: "#080006", paddingBottom: 80 }}>
      <div style={{ background: "#130010", padding: "16px 20px", borderBottom: "1px solid #2a0025" }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>سجل العمليات</div>
      </div>

      <div style={{ padding: "16px" }}>
        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            { label: "إجمالي", value: `${total} ج`, color: "#00E676" },
            { label: "فكة", value: fakka, color: "#E30613" },
            { label: "ماريد", value: mared, color: "#7c4dff" },
          ].map((s) => (
            <div key={s.label} style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 12, padding: "12px 8px", textAlign: "center" }}>
              <div style={{ color: s.color, fontWeight: 800, fontSize: 18 }}>{s.value}</div>
              <div style={{ fontSize: 12, color: "#a08090" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {transactions.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#a08090" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🧾</div>
            <div style={{ fontWeight: 700, marginBottom: 6, color: "#fff" }}>لا توجد معاملات</div>
            <div style={{ fontSize: 13 }}>ابدأ بشحن فكة أو ماريد</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {transactions.map((tx) => (
              <div key={tx.id} style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ background: tx.type === "fakka" ? "#E3061320" : "#7c4dff20", border: `1px solid ${tx.type === "fakka" ? "#E30613" : "#7c4dff"}`, borderRadius: 10, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                    {tx.type === "fakka" ? "⚡" : "📶"}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{tx.label}</div>
                    <div style={{ fontSize: 12, color: "#a08090" }}>{tx.receiver}</div>
                    <div style={{ fontSize: 11, color: "#605060" }}>{new Date(tx.date).toLocaleString("ar-EG")}</div>
                  </div>
                </div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ color: tx.success ? "#00E676" : "#E30613", fontWeight: 800, fontSize: 16 }}>{tx.amount} ج</div>
                  <div style={{ fontSize: 11, color: tx.success ? "#00E676" : "#E30613" }}>{tx.success ? "✓ ناجح" : "✗ فشل"}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
