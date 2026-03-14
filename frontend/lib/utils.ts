// lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return format(new Date(date), "dd MMM yyyy");
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return format(new Date(date), "dd MMM yyyy, HH:mm");
}

export function timeAgo(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return "0";
  return new Intl.NumberFormat("en-IN").format(n);
}

export function formatCurrency(n: number | null | undefined): string {
  if (n == null) return "₹0";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 }).format(n);
}

export function getMovementColor(type: string): string {
  const map: Record<string, string> = {
    receipt: "text-green-400",
    delivery: "text-red-400",
    transfer: "text-blue-400",
    adjustment: "text-amber-400",
  };
  return map[type] || "text-slate-400";
}

export function getMovementIcon(type: string): string {
  const map: Record<string, string> = {
    receipt: "↓",
    delivery: "↑",
    transfer: "⇄",
    adjustment: "⚡",
  };
  return map[type] || "•";
}

export const MOVEMENT_LABELS: Record<string, string> = {
  receipt: "Receipt",
  delivery: "Delivery",
  transfer: "Transfer",
  adjustment: "Adjustment",
};
