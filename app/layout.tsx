import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = { title: "My IELTS", description: "IELTS-style practice tests with AI feedback" };
export const viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <Link href="/" className="logo">My IELTS</Link>
          <nav>
            <Link href="/">Books</Link>
            {["listening", "reading", "writing", "speaking", "drills", "progress"].map((p) => (
              <Link key={p} href={`/${p}`}>{p === "progress" ? "Results" : p[0].toUpperCase() + p.slice(1)}</Link>
            ))}
          </nav>
        </header>
        <div className="content">
        <main>{children}</main>
        <footer>Original IELTS-style practice material. Not affiliated with or endorsed by IELTS, Cambridge, the British Council or IDP. Scores are estimates.</footer>
        </div>
      </body>
    </html>
  );
}
