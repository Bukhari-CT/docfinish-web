"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CreditCard, ExternalLink, Loader2, Receipt } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorState, PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage } from "@/lib/api/client";
import type { SubscriptionPlan } from "@/lib/api/types";
import { ME_KEY, useSession } from "@/lib/auth/session";
import { formatMoney, INVOICE_STATUS, invoiceLabel, planLabel } from "@/lib/invoices";
import { PLAN_MATRIX } from "@/lib/plans";
import { PRICING, yearlyMonthlyEquivalent, yearlySavingsPct } from "@/lib/site";
import { formatDate } from "@/lib/utils";

const STATUS_BADGE = {
  active: { label: "Active", variant: "success" },
  trialing: { label: "Trial", variant: "accent" },
  past_due: { label: "Payment past due", variant: "warning" },
  canceled: { label: "Canceled", variant: "secondary" },
  expired: { label: "Expired", variant: "secondary" },
} as const;

function InvoicesPanel() {
  const q = useQuery({ queryKey: ["invoices"], queryFn: () => api.billing.invoices() });

  if (q.isPending) return <Skeleton className="h-48" role="status" aria-label="Loading invoices" />;
  if (q.isError) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;

  const invoices = q.data.invoices;
  if (invoices.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-white p-10 text-center">
        <Receipt className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <h3 className="mt-3 font-medium text-ink">No invoices yet</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Payments appear here after you upgrade to Pro. Each one links to a receipt you can save or print.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">Date</th>
            <th className="px-4 py-2.5 font-medium">Invoice</th>
            <th className="px-4 py-2.5 font-medium">Plan</th>
            <th className="px-4 py-2.5 text-right font-medium">Amount</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 text-right font-medium">Receipt</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {invoices.map((inv) => {
            const st = INVOICE_STATUS[inv.status];
            return (
              <tr key={inv.id}>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(inv.date)}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{invoiceLabel(inv)}</td>
                <td className="px-4 py-3">{planLabel(inv.plan)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(inv.amountCents, inv.currency)}</td>
                <td className="px-4 py-3">
                  <Badge variant={st.variant}>{st.label}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  {inv.url ? (
                    <a
                      href={inv.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                      aria-label={`View receipt for ${invoiceLabel(inv)}`}
                    >
                      View <ExternalLink className="size-3.5" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground" title="This provider doesn't offer a hosted receipt page">
                      —
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function BillingInner() {
  const qc = useQueryClient();
  const router = useRouter();
  const params = useSearchParams();
  const { me, isPro } = useSession();
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");
  const [confirmCancel, setConfirmCancel] = useState(false);

  const sub = useQuery({ queryKey: ["subscription"], queryFn: () => api.billing.subscription() });

  // Webhooks are the source of truth: after returning from checkout, re-read entitlements a few times.
  const checkout = params.get("checkout");
  useEffect(() => {
    if (!checkout) return;
    if (checkout === "error") {
      toast.error("Checkout didn't complete", { description: "You haven't been charged. Try again or contact support." });
      router.replace("/billing");
      return;
    }
    toast.success("Thanks! Confirming your upgrade…");
    let tries = 0;
    const t = window.setInterval(() => {
      tries += 1;
      void qc.invalidateQueries({ queryKey: ME_KEY });
      void qc.invalidateQueries({ queryKey: ["subscription"] });
      if (tries >= 5) window.clearInterval(t);
    }, 2000);
    void qc.invalidateQueries({ queryKey: ME_KEY });
    router.replace("/billing");
    return () => window.clearInterval(t);
  }, [checkout, qc, router]);

  const start = useMutation({
    mutationFn: (plan: SubscriptionPlan) => api.billing.checkout(plan),
    onSuccess: ({ checkoutUrl }) => {
      window.location.assign(checkoutUrl);
    },
    onError: (e) => toast.error("Couldn't start checkout", { description: errorMessage(e) }),
  });

  const card = params.get("card");
  useEffect(() => {
    if (!card) return;
    toast.message("Demo billing", {
      id: "demo-billing",
      description: "No real card page exists in demo mode. With a live provider this opens its secure card form.",
    });
    router.replace("/billing");
  }, [card, router]);

  const addCard = useMutation({
    mutationFn: () => api.billing.paymentMethod(),
    onSuccess: ({ url }) => {
      window.location.assign(url);
    },
    onError: (e) => toast.error("Couldn't open the card page", { description: errorMessage(e) }),
  });

  const cancel = useMutation({
    mutationFn: () => api.billing.cancel(),
    onSuccess: () => {
      toast.success("Subscription canceled", { description: "You keep Pro until the end of the billing period." });
      setConfirmCancel(false);
      void qc.invalidateQueries({ queryKey: ["subscription"] });
    },
    onError: (e) => toast.error("Couldn't cancel", { description: errorMessage(e) }),
  });

  const s = sub.data?.subscription;
  const plan: SubscriptionPlan = interval === "yearly" ? "pro_yearly" : "pro_monthly";
  const billingReady = me?.billing.configured ?? true;

  return (
    <>
      <PageHeader title="Billing" description="Pro access is confirmed by our payment provider and applied automatically." />

      <Tabs defaultValue="plan">
        <TabsList className="mb-6 h-auto w-full justify-start gap-6 rounded-none border-b bg-transparent p-0">
          {[
            { value: "plan", label: "Plan", icon: CreditCard },
            { value: "invoices", label: "Invoices", icon: Receipt },
          ].map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="-mb-px flex-none gap-2 rounded-none border-b-2 border-transparent px-1 pt-1 pb-3 text-sm text-muted-foreground hover:text-ink data-[state=active]:border-cobalt data-[state=active]:bg-transparent data-[state=active]:text-ink data-[state=active]:shadow-none"
            >
              <t.icon className="size-4" aria-hidden /> {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="invoices">
          <InvoicesPanel />
        </TabsContent>
        <TabsContent value="plan">

      {sub.isPending ? (
        <Skeleton className="h-36" role="status" aria-label="Loading subscription" />
      ) : sub.isError ? (
        <ErrorState message={errorMessage(sub.error)} onRetry={() => void sub.refetch()} />
      ) : (
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle className="text-xl">{isPro ? "DocFinish Pro" : "Free plan"}</CardTitle>
              {s && <Badge variant={STATUS_BADGE[s.status].variant}>{STATUS_BADGE[s.status].label}</Badge>}
            </div>
            <CardDescription>
              {!isPro && "3 PDF exports a month, basic templates, one saved project."}
              {isPro &&
                s &&
                s.currentPeriodEnd &&
                (s.cancelAtPeriodEnd
                  ? `Access ends ${formatDate(s.currentPeriodEnd)}. You won't be charged again.`
                  : `Renews ${formatDate(s.currentPeriodEnd)} · ${s.plan === "pro_yearly" ? "billed yearly" : "billed monthly"}.`)}
              {isPro && !s && "Pro access is active on your account."}
            </CardDescription>
          </CardHeader>
          {isPro && s && !s.cancelAtPeriodEnd && s.status !== "canceled" && (
            <CardContent>
              <Button variant="outline" size="sm" onClick={() => setConfirmCancel(true)}>
                Cancel subscription
              </Button>
            </CardContent>
          )}
        </Card>
      )}

      {isPro && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="size-4" /> Payment method
            </CardTitle>
            <CardDescription>
              Add a card or replace the one on file. You enter it on our payment provider&apos;s secure page, so DocFinish never sees your
              card number.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" onClick={() => addCard.mutate()} disabled={addCard.isPending || !billingReady}>
              {addCard.isPending ? <Loader2 className="animate-spin" /> : <CreditCard />} Add or update card
            </Button>
          </CardContent>
        </Card>
      )}

      {!isPro && (
        <section className="mb-10 rounded-xl border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl text-navy">Upgrade to Pro</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Unlimited exports, Google Docs, multiple brand kits, and premium templates. No watermark on any plan.
              </p>
            </div>
            <Segmented<"monthly" | "yearly">
              aria-label="Billing interval"
              className="w-full sm:w-72"
              value={interval}
              onChange={setInterval}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: `Yearly · save ${yearlySavingsPct}%` },
              ]}
            />
          </div>
          <p className="mt-6 flex items-baseline gap-1.5">
            <span className="font-display text-5xl text-navy tabular-nums">
              ${interval === "yearly" ? yearlyMonthlyEquivalent : PRICING.monthly}
            </span>
            <span className="text-sm text-muted-foreground">/ month{interval === "yearly" && ` · $${PRICING.yearly} billed yearly`}</span>
          </p>
          <Button
            className="mt-5"
            variant="accent"
            size="lg"
            onClick={() => start.mutate(plan)}
            disabled={start.isPending || !billingReady}
          >
            {start.isPending && <Loader2 className="animate-spin" />} Upgrade to Pro
          </Button>
          {!billingReady && <p className="mt-2 text-xs text-warning">Billing isn&apos;t connected on this workspace yet.</p>}
        </section>
      )}

      <section aria-labelledby="compare">
        <h2 id="compare" className="mb-3 font-display text-xl text-navy">
          What&apos;s included
        </h2>
        <div className="overflow-hidden rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">Feature</th>
                <th className="px-4 py-2.5 font-medium">Free</th>
                <th className="px-4 py-2.5 font-medium">Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {PLAN_MATRIX.map((r) => (
                <tr key={r.feature}>
                  <td className="px-4 py-2.5">{r.feature}</td>
                  {[r.free, r.pro].map((v, i) => (
                    <td key={i} className="px-4 py-2.5 text-muted-foreground">
                      {v === true ? (
                        <Check className="size-4 text-success" aria-label="Included" />
                      ) : v === false ? (
                        <span aria-label="Not included">—</span>
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
        </TabsContent>
      </Tabs>

      <Dialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel your subscription?</DialogTitle>
            <DialogDescription>
              You&apos;ll keep Pro until {formatDate(s?.currentPeriodEnd)}. After that, projects beyond the free limit become read-only and
              premium templates are locked.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmCancel(false)}>
              Keep Pro
            </Button>
            <Button variant="destructive" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
              {cancel.isPending && <Loader2 className="animate-spin" />} Cancel subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function BillingContainer() {
  return (
    <Suspense>
      <BillingInner />
    </Suspense>
  );
}
