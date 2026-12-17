import Link from "next/link";

export default function RegisterPage() {
  return <div className="auth-wrap"><Link className="brand" href="/">Expense Tracker</Link><div className="auth-card"><h1>Create account</h1><p className="subheading">Start keeping track of your finances.</p><form><label className="field">Email<input type="email" autoComplete="email" required /></label><label className="field">Password<input type="password" autoComplete="new-password" minLength={12} required /></label><button className="button" type="button" disabled>Create account (not connected)</button></form><p className="subheading">Already have an account? <Link className="text-link" href="/login">Sign in</Link></p></div></div>;
}
