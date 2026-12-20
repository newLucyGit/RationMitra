"use client";

import { Bell, Search, ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";

export default function Topbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  const displayName = user?.name || user?.email || "Officer";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span>महाराष्ट्र शासन</span>
        <span className="breadcrumb-divider">/</span>
        <strong>Ration Mitra Workspace</strong>
      </div>

      <div className="topbar-actions">
        <div className="topbar-search">
          <Search size={16} />
          <input placeholder="Search applications..." />
          <kbd>⌘ K</kbd>
        </div>

        <button className="icon-button" aria-label="Notifications">
          <Bell size={19} />
          <span className="notification-dot" />
        </button>

        <div className="profile">
          <div className="avatar">{initials}</div>
          <div className="profile-info">
            <strong>{displayName}</strong>
            <span>{user?.roles?.join(", ") || "Officer"}</span>
          </div>
          <button
            type="button"
            className="icon-button logout-button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}