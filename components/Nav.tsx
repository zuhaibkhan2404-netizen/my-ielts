"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "@/lib/client";

export default function Nav({ admin }: { admin: boolean }) {
  const path = usePathname();
  const links = [["/", "Dashboard"], ["/library", "Test library"], ["/drills", "Drills"], ["/history", "My results"], ...(admin ? [["/admin", "Admin"]] : [])];
  return (
    <>
      <nav>{links.map(([href, label]) => <Link key={href} href={href} className={(href === "/" ? path === "/" : path.startsWith(href)) ? "on" : ""}>{label}</Link>)}</nav>
      {admin && (
        <div className="who">
          <button className="link" onClick={async () => { await api("/api/auth", { action: "logout" }); location.assign("/"); }}>Sign out</button>
        </div>
      )}
    </>
  );
}
