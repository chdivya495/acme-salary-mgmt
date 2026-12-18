import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-800",
    inactive: "bg-gray-100 text-gray-700",
    terminated: "bg-red-100 text-red-700",
    on_leave: "bg-amber-100 text-amber-700",
  };
  return map[status] ?? "bg-gray-100 text-gray-700";
}

export function getEmploymentTypeColor(type: string): string {
  const map: Record<string, string> = {
    full_time: "bg-blue-100 text-blue-800",
    part_time: "bg-purple-100 text-purple-800",
    contract: "bg-orange-100 text-orange-800",
    intern: "bg-pink-100 text-pink-800",
  };
  return map[type] ?? "bg-gray-100 text-gray-700";
}

export function titleCase(str: string): string {
  return str.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
