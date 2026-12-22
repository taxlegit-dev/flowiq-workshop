// Any address that names no page.
import Link from "next/link";
import "./not-found.css";

export const metadata = { title: "Page not found · FlowIQ" };

export default function NotFound() {
  return (
    <main className="nf">
      <div className="nf-card">
        <span className="nf-logo"><img src="/agent/logo.webp" width="30" height="30" alt="" />FLOWIQ</span>
        <h1>Page not found</h1>
        <p>This address does not open a page. It may have been typed wrongly, or the page has moved.</p>
        <div className="nf-go">
          <Link href="/products" className="nf-btn">Open your products</Link>
          <Link href="/" className="nf-link">Go to the home page</Link>
        </div>
      </div>
    </main>
  );
}
