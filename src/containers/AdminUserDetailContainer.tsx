"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState, PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage } from "@/lib/api/client";
import type { AdminUserDetailResponse, Plan, Role } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { formatDate } from "@/lib/utils";

function UserEditor({ detail }: { detail: AdminUserDetailResponse }) {
  const qc = useQueryClient();
  const { user: me } = useSession();
  const { user, usage, subscription } = detail;
  const [plan, setPlan] = useState<Plan>(user.plan);
  const [role, setRole] = useState<Role>(user.role);
  const isSelf = me?.id === user.id;
  const dirty = plan !== user.plan || role !== user.role;

  const save = useMutation({
    mutationFn: () =>
      api.admin.updateUser(user.id, {
        ...(plan !== user.plan ? { plan } : {}),
        ...(role !== user.role ? { role } : {}),
      }),
    onSuccess: (updated) => {
      qc.setQueryData(["admin", "user", user.id], updated);
      void qc.invalidateQueries({ queryKey: ["admin", "users"] });
      void qc.invalidateQueries({ queryKey: ["admin", "overview"] });
      toast.success("User updated");
    },
    onError: (e) => toast.error("Couldn't update user", { description: errorMessage(e) }),
  });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <Row label="Name" value={user.name || "—"} />
          <Row label="Joined" value={formatDate(user.createdAt)} />
          <Row label="Email verified" value={user.emailVerified ? "Yes" : "No"} />
          <Row label="Projects" value={String(usage.projects)} />
          <Row label="PDF exports this month" value={String(usage.pdfExports)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
          <CardDescription>From the payment provider, if any.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {subscription ? (
            <>
              <Row label="Provider" value={subscription.provider} />
              <Row label="Status" value={<Badge variant="secondary">{subscription.status}</Badge>} />
              <Row label="Billing" value={subscription.plan === "pro_yearly" ? "Yearly" : "Monthly"} />
              <Row label="Period ends" value={formatDate(subscription.currentPeriodEnd)} />
              <Row label="Cancels at period end" value={subscription.cancelAtPeriodEnd ? "Yes" : "No"} />
            </>
          ) : (
            <p className="text-muted-foreground">No subscription on record.</p>
          )}
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Access</CardTitle>
          <CardDescription>
            Plan changes made here apply immediately. A later billing webhook can overwrite the plan for subscribers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-plan">Plan</Label>
              <NativeSelect className="w-40" id="admin-plan" value={plan} onChange={(e) => setPlan(e.target.value as Plan)}>
                <option value="free">Free</option>
                <option value="pro">Pro</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-role">Role</Label>
              <NativeSelect
                className="w-40"
                id="admin-role"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                disabled={isSelf}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </NativeSelect>
            </div>
            <Button variant="accent" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
          {isSelf && <p className="mt-3 text-xs text-muted-foreground">You can&apos;t change your own role.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right text-ink">{value}</span>
    </div>
  );
}

export function AdminUserDetailContainer({ userId }: { userId: string }) {
  const q = useQuery({
    queryKey: ["admin", "user", userId],
    queryFn: ({ signal }) => api.admin.user(userId, signal),
  });

  return (
    <>
      <PageHeader
        title={q.data ? q.data.user.name || q.data.user.email : "User"}
        description={q.data ? `Role: ${q.data.user.role}, plan: ${q.data.user.plan}` : undefined}
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/users">
              <ArrowLeft /> All users
            </Link>
          </Button>
        }
      />
      {q.isPending ? (
        <Skeleton className="h-64" role="status" aria-label="Loading user" />
      ) : q.isError ? (
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <UserEditor key={`${q.data.user.id}:${q.data.user.plan}:${q.data.user.role}`} detail={q.data} />
      )}
    </>
  );
}
