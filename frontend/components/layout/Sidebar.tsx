"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, ArrowDownToLine, ArrowUpFromLine,
  ArrowLeftRight, SlidersHorizontal, History, BarChart3,
  Warehouse, User, LogOut, ChevronRight, Boxes, Bell
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Products", href: "/products", icon: Package },
  { type: "divider", label: "Operations" },
  { label: "Receipts", href: "/receipts", icon: ArrowDownToLine },
  { label: "Deliveries", href: "/deliveries", icon: ArrowUpFromLine },
  { label: "Transfers", href: "/transfers", icon: ArrowLeftRight },
  { label: "Adjustments", href: "/adjustments", icon: SlidersHorizontal },
  { label: "Move History", href: "/movements", icon: History },
  { type: "divider", label: "Insights" },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Heatmap", href: "/heatmap", icon: Warehouse },
  { type: "divider", label: "Settings" },
  { label: "Warehouses", href: "/settings/warehouses", icon: Boxes },
  { label: "Notifications", href: "/settings/notifications", icon: Bell },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  return (
    <aside className="w-[220px] flex-shrink-0 flex flex-col h-screen sticky top-0"
      style={{ background: "var(--bg-surface)", borderRight: "1px solid var(--border-subtle)" }}>

      {/* Logo */}
      <div className="px-5 py-5 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: "var(--accent)", color: "#0f172a" }}>
          <Boxes size={16} strokeWidth={2.5} />
        </div>
        <span className="font-display font-bold text-lg tracking-tight" style={{ color: "var(--text-primary)" }}>
          Core<span style={{ color: "var(--accent)" }}>Inv</span>
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
        {navItems.map((item, i) => {
          if (item.type === "divider") {
            return (
              <div key={i} className="pt-4 pb-1.5 px-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                  {item.label}
                </p>
              </div>
            );
          }
          const Icon = item.icon!;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href!}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                active ? "nav-active" : "hover:bg-[var(--bg-elevated)]"
              )}
              style={{ color: active ? "var(--accent)" : "var(--text-secondary)" }}>
              <Icon size={16} strokeWidth={active ? 2.5 : 2} />
              <span className="flex-1">{item.label}</span>
              {active && <ChevronRight size={12} />}
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="px-3 py-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
        <Link href="/profile"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all hover:bg-[var(--bg-elevated)]">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
            style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>
            {user?.name?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>{user?.name || "User"}</p>
            <p className="text-xs capitalize" style={{ color: "var(--text-muted)" }}>{user?.role}</p>
          </div>
        </Link>
        <button onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-all mt-1"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={e => (e.currentTarget.style.color = "#f87171")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}>
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
