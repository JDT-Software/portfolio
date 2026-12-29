import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main id="content" tabIndex={-1} className="wrap section">
      <h1>This page isn&apos;t here</h1>
      <p className="lead">The address may have changed, or the page was never published.</p>
      <div className="row"><Link className="btn" href="/">Go to the home page</Link></div>
    </main>
  );
}
