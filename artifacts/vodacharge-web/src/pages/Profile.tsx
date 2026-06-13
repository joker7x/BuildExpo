import { useApp } from "@/context/AppContext";
import { useLocation } from "wouter";

export default function Profile() {
  const { user, logout } = useApp();
  const [, navigate] = useLocation();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080006", paddingBottom: 80 }}>
      <div style={{ background: "#130010", padding: "16px 20px", borderBottom: "1px solid #2a0025" }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>الملف الشخصي</div>
      </div>

      <div style={{ padding: "24px 16px" }}>
        {/* Avatar */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ background: "linear-gradient(135deg, #E30613, #7c0008)", borderRadius: "50%", width: 80, height: 80, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, margin: "0 auto 12px" }}>👤</div>
          {user ? (
            <>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{user.msisdn}</div>
              <div style={{ color: "#00E676", fontSize: 13, marginTop: 4 }}>● متصل بفودافون</div>
            </>
          ) : (
            <>
              <div style={{ fontWeight: 700, fontSize: 16, color: "#a08090" }}>غير مسجّل</div>
              <div style={{ color: "#E30613", fontSize: 13, marginTop: 4 }}>● غير متصل</div>
            </>
          )}
        </div>

        {/* Info Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 }}>
          <div style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#a08090" }}>رقم الموبايل</span>
            <span style={{ fontWeight: 700 }}>{user?.msisdn || "—"}</span>
          </div>
          <div style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#a08090" }}>الشبكة</span>
            <span style={{ fontWeight: 700, color: "#E30613" }}>فودافون مصر</span>
          </div>
          <div style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#a08090" }}>نوع الدخول</span>
            <span style={{ fontWeight: 700, color: "#00E676" }}>Seamless</span>
          </div>
        </div>

        {/* Version */}
        <div style={{ background: "#130010", border: "1px solid #2a0025", borderRadius: 14, padding: "16px 20px", marginBottom: 20, textAlign: "center" }}>
          <div style={{ color: "#a08090", fontSize: 13 }}>الإصدار</div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>VodaCharge v1.0</div>
        </div>

        {/* Logout */}
        {user && (
          <button
            onClick={handleLogout}
            style={{ width: "100%", background: "#E30613", color: "#fff", border: "none", borderRadius: 14, padding: "16px", fontWeight: 700, fontSize: 16, cursor: "pointer", fontFamily: "Cairo, sans-serif" }}
          >
            تسجيل الخروج
          </button>
        )}
      </div>
    </div>
  );
}
