"use client";

import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import Link from "next/link";
import { ErrorState, PageHeader } from "@/components/app/page-header";
import { StatCard, StatGroup } from "@/components/admin/stat-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api/client";

const n = (value: number) => value.toLocaleString("en-US");

export function AdminOverviewContainer() {
  const q = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: ({ signal }) => api.admin.overview(signal),
    refetchInterval: 60_000,
  });

  return (
    <>
      <PageHeader
        title="Admin"
        description="Platform totals and recent activity."
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/users">
              <Users /> Manage users
            </Link>
          </Button>
        }
      />
      {q.isPending ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" role="status" aria-label="Loading stats">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <>
          <StatGroup title="Users">
            <StatCard label="Total users" value={n(q.data.stats.users.total)} />
            <StatCard label="Pro" value={n(q.data.stats.users.pro)} hint={`${n(q.data.stats.users.free)} on Free`} />
            <StatCard label="Admins" value={n(q.data.stats.users.admins)} />
            <StatCard label="New, 7 days" value={n(q.data.stats.users.newLast7Days)} />
            <StatCard label="New, 30 days" value={n(q.data.stats.users.newLast30Days)} />
          </StatGroup>
          <StatGroup title="Content">
            <StatCard label="Projects" value={n(q.data.stats.content.projects)} />
            <StatCard label="Documents" value={n(q.data.stats.content.documents)} />
          </StatGroup>
          <StatGroup title="Conversions">
            <StatCard label="Total jobs" value={n(q.data.stats.conversions.total)} />
            <StatCard label="Queued now" value={n(q.data.stats.conversions.queued)} />
            <StatCard label="Last 24 hours" value={n(q.data.stats.conversions.last24Hours)} hint={`${n(q.data.stats.conversions.failedLast24Hours)} failed`} />
          </StatGroup>
          <StatGroup title="Usage, last 30 days">
            <StatCard label="PDF exports" value={n(q.data.stats.usage.pdfExportsLast30Days)} />
            <StatCard label="Provider cost" value={formatCents(q.data.stats.usage.providerCostCentsLast30Days)} />
          </StatGroup>
        </>
      )}
    </>
  );
}
