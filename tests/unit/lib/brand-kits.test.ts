import { describe, expect, it } from "vitest";
import { brandKitQuotaState, describePage } from "@/lib/brand-kits";

describe("brandKitQuotaState", () => {
  it("lets a free user with no kit create their first one", () => {
    expect(brandKitQuotaState({ limit: 1, used: 0 })).toMatchObject({ canCreate: true, label: "0 of 1 brand kit used" });
  });

  it("blocks a free user who already has one kit", () => {
    expect(brandKitQuotaState({ limit: 1, used: 1 })).toMatchObject({ canCreate: false, limit: 1, label: "1 of 1 brand kit used" });
  });

  it("never blocks an unlimited plan", () => {
    expect(brandKitQuotaState({ limit: null, used: 7 })).toMatchObject({ canCreate: true, label: "7 brand kits" });
    expect(brandKitQuotaState({ limit: null, used: 1 }).label).toBe("1 brand kit");
  });

  it("allows creating while the quota is still unknown", () => {
    expect(brandKitQuotaState(undefined).canCreate).toBe(true);
  });
});

describe("describePage", () => {
  it("collapses equal margins", () => {
    expect(describePage({ defaultPageSize: "A4", defaultMargins: { top: 20, right: 20, bottom: 20, left: 20 } })).toBe("A4 · 20 mm");
  });

  it("shows vertical/horizontal when they differ in pairs", () => {
    expect(describePage({ defaultPageSize: "Letter", defaultMargins: { top: 22, right: 20, bottom: 22, left: 20 } })).toBe("Letter · 22/20 mm");
  });

  it("lists all four sides when they are all different", () => {
    expect(describePage({ defaultPageSize: "A4", defaultMargins: { top: 10, right: 20, bottom: 30, left: 40 } })).toBe("A4 · 10/20/30/40 mm");
  });
});
