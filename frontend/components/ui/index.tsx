"use client";
import { ReactNode } from "react";
import { cn, formatNumber } from "@/lib/utils";
import { X, AlertCircle, Inbox } from "lucide-react";

// ── Page Header ───────────────────────────────────────────────────────────────
export function PageHeader({
  title, subtitle, actions, icon: Icon
}: {
  title: string; subtitle?: string; actions?: ReactNode; icon?: any;
}) {
  return (
    <div className="flex items-start justify-between mb-6 gap-4">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>
            <Icon size={20} />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-display font-bold" style={{ color: "var(--text-primary)" }}>{title}</h1>
          {subtitle && <p className="text-sm mt-0.5" style={{ color: "var(--text-secondary)" }}>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  );
}

// ── KPI Stat Card ─────────────────────────────────────────────────────────────
export function StatCard({
  label, value, sub, icon: Icon, color = "amber", trend
}: {
  label: string; value: string | number; sub?: string;
  icon?: any; color?: "amber" | "green" | "red" | "blue" | "orange";
  trend?: "up" | "down";
}) {
  const colorMap = {
    amber: { bg: "rgba(245,158,11,0.1)", text: "#fbbf24", border: "rgba(245,158,11,0.2)" },
    green: { bg: "rgba(34,197,94,0.1)", text: "#4ade80", border: "rgba(34,197,94,0.2)" },
    red: { bg: "rgba(239,68,68,0.1)", text: "#f87171", border: "rgba(239,68,68,0.2)" },
    blue: { bg: "rgba(59,130,246,0.1)", text: "#60a5fa", border: "rgba(59,130,246,0.2)" },
    orange: { bg: "rgba(249,115,22,0.1)", text: "#fb923c", border: "rgba(249,115,22,0.2)" },
  };
  const c = colorMap[color];

  return (
    <div className="glass kpi-card p-5 rounded-xl" style={{ "--kpi-color": c.text } as any}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-muted)" }}>{label}</p>
          <p className="text-3xl font-display font-bold" style={{ color: c.text }}>
            {typeof value === "number" ? formatNumber(value) : value}
          </p>
          {sub && <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{sub}</p>}
        </div>
        {Icon && (
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────
export function Badge({ status }: { status: string }) {
  return <span className={`badge badge-${status?.toLowerCase()}`}>{status?.replace("_", " ")}</span>;
}

// ── Modal ──────────────────────────────────────────────────────────────────────
export function Modal({
  open, onClose, title, children, size = "md"
}: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  if (!open) return null;
  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cn("glass-elevated w-full rounded-2xl shadow-2xl animate-slide-in", widths[size])}
        style={{ maxHeight: "90vh", overflowY: "auto" }}>
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: "var(--border-subtle)" }}>
          <h2 className="text-lg font-display font-bold" style={{ color: "var(--text-primary)" }}>{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
            style={{ color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ── Table Wrapper ─────────────────────────────────────────────────────────────
export function DataTable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="glass rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className={cn("data-table", className)}>{children}</table>
      </div>
    </div>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>
        <Inbox size={28} />
      </div>
      <p className="text-base font-semibold" style={{ color: "var(--text-secondary)" }}>{title}</p>
      {subtitle && <p className="text-sm" style={{ color: "var(--text-muted)" }}>{subtitle}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ── Loading Spinner ───────────────────────────────────────────────────────────
export function Spinner({ size = 24 }: { size?: number }) {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="rounded-full border-2 border-t-transparent animate-spin"
        style={{ width: size, height: size, borderColor: "var(--accent)", borderTopColor: "transparent" }} />
    </div>
  );
}

// ── Search Input ──────────────────────────────────────────────────────────────
export function SearchInput({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div className="relative">
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
      </svg>
      <input className="input pl-9 w-64" value={value}
        onChange={(e) => onChange(e.target.value)} placeholder={placeholder || "Search..."} />
    </div>
  );
}

// ── Confirm Dialog ────────────────────────────────────────────────────────────
export function ConfirmDialog({ open, onClose, onConfirm, title, message, danger }: {
  open: boolean; onClose: () => void; onConfirm: () => void;
  title: string; message: string; danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex gap-3 mb-5">
        <AlertCircle size={20} className="flex-shrink-0 mt-0.5" style={{ color: danger ? "#f87171" : "#fbbf24" }} />
        <p style={{ color: "var(--text-secondary)" }}>{message}</p>
      </div>
      <div className="flex gap-3 justify-end">
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className={cn("btn", danger ? "btn-danger" : "btn-primary")} onClick={() => { onConfirm(); onClose(); }}>
          Confirm
        </button>
      </div>
    </Modal>
  );
}

// ── Form Field ────────────────────────────────────────────────────────────────
export function FormField({ label, required, error, children }: {
  label: string; required?: boolean; error?: string; children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
        {label} {required && <span style={{ color: "#f87171" }}>*</span>}
      </label>
      {children}
      {error && <p className="text-xs" style={{ color: "#f87171" }}>{error}</p>}
    </div>
  );
}

// ── Pagination ─────────────────────────────────────────────────────────────────
export function Pagination({ page, total, limit, onChange }: {
  page: number; total: number; limit: number; onChange: (p: number) => void;
}) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
      </p>
      <div className="flex gap-1.5">
        <button className="btn btn-secondary py-1.5 px-3 text-xs" onClick={() => onChange(page - 1)} disabled={page === 1}>Prev</button>
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
          <button key={p} className={cn("btn py-1.5 px-3 text-xs", p === page ? "btn-primary" : "btn-secondary")}
            onClick={() => onChange(p)}>{p}</button>
        ))}
        <button className="btn btn-secondary py-1.5 px-3 text-xs" onClick={() => onChange(page + 1)} disabled={page === totalPages}>Next</button>
      </div>
    </div>
  );
}
