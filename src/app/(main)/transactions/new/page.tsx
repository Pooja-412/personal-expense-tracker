import { TransactionForm } from "@/components/transactions/transaction-form";

export default function NewTransactionPage() {
  return <><div className="page-heading"><div><h1>Add transaction</h1><p className="subheading">Record income or an expense</p></div></div><div className="note">Saving is not connected yet. The API must validate the fields and assign the owner from the authenticated session.</div><TransactionForm /></>;
}
