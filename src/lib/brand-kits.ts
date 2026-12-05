import type { BrandKit, BrandKitInput, BrandKitsResponse, SavedBrandKit } from "@/lib/api/types";

export interface BrandKitQuotaState {
  limit: number | null;
  used: number;
  canCreate: boolean;
  label: string;
}

export function brandKitQuotaState(quota: BrandKitsResponse["quota"] | undefined): BrandKitQuotaState {
  const limit = quota?.limit ?? null;
  const used = quota?.used ?? 0;
  if (limit === null) {
    return { limit, used, canCreate: true, label: used === 1 ? "1 brand kit" : `${used} brand kits` };
  }
  return { limit, used, canCreate: used < limit, label: `${used} of ${limit} brand ${limit === 1 ? "kit" : "kits"} used` };
}

export function describePage(kit: Pick<BrandKit, "defaultPageSize" | "defaultMargins">): string {
  const { top, right, bottom, left } = kit.defaultMargins;
  const margins = top === bottom && left === right ? (top === left ? `${top}` : `${top}/${left}`) : `${top}/${right}/${bottom}/${left}`;
  return `${kit.defaultPageSize === "Letter" ? "Letter" : "A4"} · ${margins} mm`;
}

export const BRAND_KITS_KEY = ["brand-kits"] as const;

export const EMPTY_BRAND_KIT: BrandKitInput = {
  name: "My brand",
  companyName: "",
  logoDataUrl: null,
  primaryColor: "#0f1b2d",
  accentColor: "#2448e0",
  textColor: "#14161a",
  headingFont: "source-serif",
  bodyFont: "inter",
  headerPresets: [],
  defaultPageSize: "A4",
  defaultMargins: { top: 22, right: 20, bottom: 22, left: 20 },
};

export function toBrandKitInput(kit: SavedBrandKit): BrandKitInput {
  const { id, updatedAt, ...rest } = kit;
  void id;
  void updatedAt;
  return rest;
}
