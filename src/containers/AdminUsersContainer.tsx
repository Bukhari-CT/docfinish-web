"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, ErrorState, PageHeader } from "@/components/app/page-header";
import { UsersTable } from "@/components/admin/users-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { adminUsersQuery, DEFAULT_ADMIN_FILTERS, totalPages, type AdminUserFilters } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api/client";
import type { Plan, Role } from "@/lib/api/types";

const SEARCH_DEBOUNCE_MS = 300;

export function AdminUsersContainer() {
  const [filters, setFilters] = useState<AdminUserFilters>(DEFAULT_ADMIN_FILTERS);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setFilters((f) => (f.q === search ? f : { ...f, q: search, page: 1 })), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [search]);

  const query = adminUsersQuery(filters);
  const q = useQuery({
    queryKey: ["admin", "users", query],
    queryFn: ({ signal }) => api.admin.users(query, signal),
    placeholderData: keepPreviousData,
  });

  const pages = q.data ? totalPages(q.data.total, q.data.pageSize) : 1;

  return (
    <>
      <PageHeader title="Users" description="Search accounts, then open one to change its plan or role." />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search users"
            className="pl-9"
            maxLength={100}
          />
        </div>
        <NativeSelect
          className="w-32"
          aria-label="Filter by plan"
          value={filters.plan}
          onChange={(e) => setFilters({ ...filters, plan: e.target.value as Plan | "", page: 1 })}
        >
          <option value="">All plans</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </NativeSelect>
        <NativeSelect
          className="w-32"
          aria-label="Filter by role"
          value={filters.role}
          onChange={(e) => setFilters({ ...filters, role: e.target.value as Role | "", page: 1 })}
        >
          <option value="">All roles</option>
          <option value="user">Users</option>
          <option value="admin">Admins</option>
        </NativeSelect>
      </div>

      {q.isPending ? (
        <Skeleton className="h-64" role="status" aria-label="Loading users" />
      ) : q.isError ? (
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.data.users.length === 0 ? (
        <EmptyState icon={<Users />} title="No users found" description="Try a different search or clear the filters." />
      ) : (
        <>
          <UsersTable users={q.data.users} />
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {q.data.total.toLocaleString("en-US")} {q.data.total === 1 ? "user" : "users"}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              >
                <ChevronLeft /> Previous
              </Button>
              <span aria-live="polite">
                Page {filters.page} of {pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page >= pages}
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              >
                Next <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
