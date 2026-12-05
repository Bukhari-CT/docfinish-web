import type { Invoice, InvoiceStatus, SubscriptionPlan } from "@/lib/api/types";

export const INVOICE_STATUS: Record<InvoiceStatus, { label: string; variant: "success" | "warning" | "secondary" | "destructive" }> = {
  paid: { label: "Paid", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  refunded: { label: "Refunded", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
};

export function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function planLabel(plan: SubscriptionPlan): string {
  return plan === "pro_yearly" ? "DocFinish Pro · yearly" : "DocFinish Pro · monthly";
}

export function invoiceLabel(invoice: Pick<Invoice, "number" | "id">): string {
  return invoice.number ?? `#${invoice.id.slice(-8)}`;
}
