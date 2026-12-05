import { describe, expect, it } from "vitest";
import { formatMoney, INVOICE_STATUS, invoiceLabel, planLabel } from "@/lib/invoices";

describe("invoices helpers", () => {
  it("formats cents as currency", () => {
    expect(formatMoney(1200, "USD")).toBe("$12.00");
    expect(formatMoney(9600, "USD")).toBe("$96.00");
  });

  it("falls back for an unknown currency code", () => {
    expect(formatMoney(500, "zz")).toBe("5.00 zz");
  });

  it("labels plans", () => {
    expect(planLabel("pro_monthly")).toBe("DocFinish Pro · monthly");
    expect(planLabel("pro_yearly")).toBe("DocFinish Pro · yearly");
  });

  it("uses the invoice number, else a short id", () => {
    expect(invoiceLabel({ number: "DEMO-0001", id: "x" })).toBe("DEMO-0001");
    expect(invoiceLabel({ number: null, id: "inv_mock_sub_abcdef123456" })).toBe("#ef123456");
  });

  it("covers every status", () => {
    expect(Object.keys(INVOICE_STATUS).sort()).toEqual(["failed", "paid", "pending", "refunded"]);
  });
});
