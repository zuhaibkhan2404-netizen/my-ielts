import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import { currentUser } from "@/lib/auth";
import "./globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My IELTS", description: "IELTS practice and mock tests with AI feedback" };
export const viewport = { width: "device-width", initialScale: 1 };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body className={user ? "app" : ""}>
        <header>
          <Link href="/" className="logo">My IELTS</Link>
          {user && <Nav name={user.name} admin={user.role === "admin"} />}
        </header>
        <div className="content">
          <main>{children}</main>
          <footer>Not affiliated with or endorsed by IELTS, Cambridge, the British Council or IDP. Band scores are estimates.</footer>
        </div>
      </body>
    </html>
  );
}
