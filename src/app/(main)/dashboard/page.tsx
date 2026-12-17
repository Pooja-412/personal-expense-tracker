import Link from "next/link";

export default function DashboardPage() {
  return <>
    <div className="page-heading"><div><h1>Dashboard</h1><p className="subheading">Your monthly snapshot</p></div><Link className="button" href="/transactions/new">Add transaction</Link></div>
    <div className="note">This is a starter screen. Connect authentication and user-scoped transaction data before showing real financial information.</div>
    <section className="summary-grid" aria-label="Monthly totals">
      <article className="card"><div className="stat-label">Income this month</div><div className="stat-value income">—</div></article>
      <article className="card"><div className="stat-label">Expenses this month</div><div className="stat-value expense">—</div></article>
      <article className="card"><div className="stat-label">Net balance</div><div className="stat-value">—</div></article>
    </section>
    <section><div className="section-heading"><h2>Recent transactions</h2><Link className="text-link" href="/transactions">View all</Link></div><div className="card empty-state"><strong>No transactions yet</strong>Add your first transaction to start tracking your month.<br/><Link className="button" href="/transactions/new">Add your first transaction</Link></div></section>
  </>;
}
