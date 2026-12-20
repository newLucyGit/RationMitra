
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";

const navigation = [
  {
    title: "मुख्य विभाग",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Applications", href: "/applications", icon: FileText },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <div className="brand-mark">र</div>
        <div>
          <div className="brand-name">रेशन मित्र</div>
          <div className="brand-subtitle">RATION MITRA</div>
        </div>
      </Link>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="side-navigation">
        {navigation.map((group) => (
          <div className="nav-group" key={group.title}>
            <div className="nav-group-title">{group.title}</div>

            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  href={item.href}
                  key={item.label}
                  className={`nav-link ${active ? "active" : ""}`}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {active && <ChevronRight size={15} className="nav-arrow" />}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <Link href="/applications" className="nav-link">
          <HelpCircle size={18} />
          <span>Help & Support</span>
        </Link>

        <div className="sidebar-footer">
          <div className="secure-icon">
            <ShieldCheck size={19} />
          </div>
          <div>
            <div className="secure-title">Secure Workspace</div>
            <div className="secure-subtitle">Officer access only</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
