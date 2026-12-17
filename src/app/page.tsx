import { redirect } from "next/navigation";

export default function HomePage() {
  // Replace with a session-aware redirect when authentication is implemented.
  redirect("/dashboard");
}
