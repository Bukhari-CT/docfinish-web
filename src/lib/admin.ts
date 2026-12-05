import type { Plan, Role } from "@/lib/api/types";

export interface AdminUserFilters {
  q: string;
  plan: Plan | "";
  role: Role | "";
  page: number;
  pageSize: number;
}

export const DEFAULT_ADMIN_FILTERS: AdminUserFilters = { q: "", plan: "", role: "", page: 1, pageSize: 25 };

export function adminUsersQuery(filters: AdminUserFilters): string {
  const params = new URLSearchParams();
  const q = filters.q.trim();
  if (q) params.set("q", q);
  if (filters.plan) params.set("plan", filters.plan);
  if (filters.role) params.set("role", filters.role);
  params.set("page", String(Math.max(1, Math.floor(filters.page))));
  params.set("pageSize", String(Math.min(100, Math.max(1, Math.floor(filters.pageSize)))));
  return `?${params.toString()}`;
}

export function totalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function isAdmin(user: { role: Role } | null | undefined): boolean {
  return user?.role === "admin";
}
