import Link from "next/link";

export default function LoginPage() {
  return <div className="auth-wrap"><Link className="brand" href="/">Expense Tracker</Link><div className="auth-card"><h1>Welcome back</h1><p className="subheading">Sign in to continue to your account.</p><form><label className="field">Email<input type="email" autoComplete="email" required /></label><label className="field">Password<input type="password" autoComplete="current-password" required /></label><button className="button" type="button" disabled>Sign in (not connected)</button></form><p className="subheading">New here? <Link className="text-link" href="/register">Create an account</Link></p></div></div>;
}
