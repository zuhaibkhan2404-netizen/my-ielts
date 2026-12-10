"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api } from "@/lib/client";

export default function Nav({ name, admin }: { name: string; admin: boolean }) {
  const path = usePathname();
  const links = [["/", "Dashboard"], ["/library", "Test library"], ["/drills", "Drills"], ["/history", "My results"], ...(admin ? [["/admin", "Admin"]] : [])];
  return (
    <>
      <nav>{links.map(([href, label]) => <Link key={href} href={href} className={(href === "/" ? path === "/" : path.startsWith(href)) ? "on" : ""}>{label}</Link>)}</nav>
      <div className="who">
        <span className="muted">{name}</span>
        <button className="link" onClick={async () => { await api("/api/auth", { action: "logout" }); location.assign("/login"); }}>Sign out</button>
      </div>
    </>
  );
}
