const categories = ["Food", "Transport", "Housing", "Utilities", "Health", "Shopping", "Salary", "Other"];

export function TransactionForm() {
  return <form className="card" style={{ maxWidth: 640, marginTop: 20 }}>
    <label className="field">Type<select defaultValue="expense"><option value="expense">Expense</option><option value="income">Income</option></select></label>
    <label className="field">Amount<input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" required /></label>
    <label className="field">Currency<select defaultValue="INR"><option value="INR">INR — Indian Rupee</option><option value="USD">USD — US Dollar</option><option value="EUR">EUR — Euro</option></select></label>
    <label className="field">Category<select defaultValue="" required><option value="" disabled>Choose a category</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
    <label className="field">Date<input type="date" required /></label>
    <label className="field">Note <span style={{ color: "var(--muted)", fontWeight: 400 }}>(optional)</span><textarea rows={3} maxLength={240} /></label>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}><button className="button secondary" type="button">Cancel</button><button className="button" type="button" disabled>Save transaction (not connected)</button></div>
  </form>;
}
