import Link from "next/link";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transactions", label: "Transactions" },
  { href: "/transactions/new", label: "Add transaction" },
];

export function AppShell({ children, active }: { children: React.ReactNode; active: string }) {
  return <div className="shell">
    <header className="topbar"><Link className="brand" href="/dashboard">Expense Tracker</Link><div className="top-actions"><span>Account</span><span className="avatar" aria-label="Account">A</span></div></header>
    <div className="frame">
      <aside className="sidebar" aria-label="Main navigation">{navItems.map((item) => <Link key={item.href} className={`nav-link${active === item.href ? " active" : ""}`} href={item.href}>{item.label}</Link>)}</aside>
      <main className="content">{children}</main>
    </div>
    <nav className="mobile-nav" aria-label="Main navigation">{navItems.map((item) => <Link key={item.href} href={item.href}>{item.label === "Add transaction" ? "Add +" : item.label}</Link>)}</nav>
  </div>;
}
