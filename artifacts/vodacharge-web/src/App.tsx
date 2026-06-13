import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { AppProvider } from "@/context/AppContext";
import Home from "@/pages/Home";
import Charge from "@/pages/Charge";
import History from "@/pages/History";
import Profile from "@/pages/Profile";

function TabBar() {
  const [location] = useLocation();

  const tabs = [
    { path: "/", label: "الرئيسية", icon: "🏠" },
    { path: "/charge", label: "شحن", icon: "⚡" },
    { path: "/history", label: "السجل", icon: "🕐" },
    { path: "/profile", label: "البروفايل", icon: "👤" },
  ];

  return (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: "#130010", borderTop: "1px solid #2a0025",
      display: "flex", zIndex: 100,
    }}>
      {tabs.map((tab) => {
        const active = location === tab.path || (tab.path !== "/" && location.startsWith(tab.path));
        return (
          <Link key={tab.path} href={tab.path} style={{ flex: 1, textDecoration: "none" }}>
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              padding: "10px 0",
              color: active ? "#E30613" : "#605060",
              borderTop: active ? "2px solid #E30613" : "2px solid transparent",
            }}>
              <span style={{ fontSize: 20 }}>{tab.icon}</span>
              <span style={{ fontSize: 11, marginTop: 3, fontFamily: "Cairo, sans-serif", fontWeight: active ? 700 : 400 }}>
                {tab.label}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function Router() {
  return (
    <>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/charge" component={Charge} />
        <Route path="/history" component={History} />
        <Route path="/profile" component={Profile} />
      </Switch>
      <TabBar />
    </>
  );
}

function App() {
  return (
    <AppProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
    </AppProvider>
  );
}

export default App;
