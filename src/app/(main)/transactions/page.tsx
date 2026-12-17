import Link from "next/link";

export default function TransactionsPage() {
  return <>
    <div className="page-heading"><div><h1>Transactions</h1><p className="subheading">Review your income and expenses</p></div><Link className="button" href="/transactions/new">Add transaction</Link></div>
    <div className="card"><div className="section-heading"><h2>All transactions</h2><div className="top-actions"><label htmlFor="type-filter">Type</label><select id="type-filter" defaultValue="all"><option value="all">All</option><option value="income">Income</option><option value="expense">Expenses</option></select></div></div>
      <div className="empty-state"><strong>No transactions yet</strong>Your saved transactions will appear here.<br/><Link className="button" href="/transactions/new">Add your first transaction</Link></div>
    </div>
  </>;
}
