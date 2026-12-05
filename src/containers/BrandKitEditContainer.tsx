"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ImagePlus, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ErrorState, PageHeader } from "@/components/app/page-header";
import { useGate } from "@/components/providers/gate-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage, isApiError } from "@/lib/api/client";
import type { BrandKitInput } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { BRAND_KITS_KEY, brandKitQuotaState, EMPTY_BRAND_KIT, toBrandKitInput } from "@/lib/brand-kits";
import { DOC_FONTS, fontStack } from "@/lib/fonts";

const LOGO_MAX_BYTES = 360 * 1024; // base64 inflates ~4/3; API caps the data URL at 500 KB.

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="size-9 cursor-pointer rounded-md border bg-white p-0.5" />
        <Input
          aria-label={`${label} hex`}
          value={value}
          onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && onChange(e.target.value)}
          className="h-9 font-mono text-sm uppercase"
          maxLength={7}
        />
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/brand-kit" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink">
      <ArrowLeft className="size-4" /> All brand kits
    </Link>
  );
}

export function BrandKitEditContainer({ kitId }: { kitId: string | null }) {
  const { isPro, status } = useSession();
  const q = useQuery({ queryKey: BRAND_KITS_KEY, queryFn: () => api.brandKits.list(), enabled: status === "authenticated" });

  if (q.isPending) return <Skeleton className="h-96" role="status" aria-label="Loading brand kit" />;
  if (q.isError) {
    return (
      <>
        <BackLink />
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      </>
    );
  }

  const kit = kitId ? q.data.brandKits.find((k) => k.id === kitId) : null;
  if (kitId && !kit) {
    return (
      <>
        <BackLink />
        <ErrorState message="That brand kit doesn't exist or was deleted." />
      </>
    );
  }

  const quota = brandKitQuotaState(q.data.quota);
  if (!kitId && !quota.canCreate) {
    return (
      <>
        <BackLink />
        <PageHeader title="New brand kit" />
        <p className="rounded-lg border border-[#e8d9ad] bg-[#fdf8ea] px-4 py-3 text-sm text-[#6b4f12]">
          Free includes one brand kit and you&apos;re already using it. <Link href="/billing" className="font-semibold underline">Upgrade to Pro</Link> for multiple brand
          kits, or <Link href="/brand-kit" className="font-semibold underline">edit your existing kit</Link>.
        </p>
      </>
    );
  }

  return (
    <>
      <BackLink />
      <PageHeader title={kit ? `Edit “${kit.name}”` : "New brand kit"} description="Applied from any document's settings panel." />
      <BrandKitForm key={kitId ?? "new"} kitId={kitId} initial={kit ? toBrandKitInput(kit) : EMPTY_BRAND_KIT} isPro={isPro} />
    </>
  );
}

function BrandKitForm({ kitId, initial, isPro }: { kitId: string | null; initial: BrandKitInput; isPro: boolean }) {
  const router = useRouter();
  const qc = useQueryClient();
  const gate = useGate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [kit, setKit] = useState<BrandKitInput>(initial);

  const save = useMutation({
    mutationFn: () => {
      const body = { ...kit, name: kit.name.trim() || "My brand", headerPresets: isPro ? kit.headerPresets : [] };
      return kitId ? api.brandKits.update(kitId, body) : api.brandKits.create(body);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: BRAND_KITS_KEY });
      toast.success("Brand kit saved", { description: "Apply it from any document's settings panel." });
      router.push("/brand-kit");
    },
    onError: (e) => {
      if (isApiError(e) && e.isQuotaExceeded) {
        gate.requireUpgrade({ title: "Free includes one brand kit", reason: "Upgrade to Pro to save multiple brand kits.", quota: e.quota });
        return;
      }
      toast.error("Couldn't save brand kit", { description: errorMessage(e) });
    },
  });

  const set = <K extends keyof BrandKitInput>(k: K, v: BrandKitInput[K]) => setKit((s) => ({ ...s, [k]: v }));

  function onLogo(file: File | undefined) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) return void toast.error("Use a PNG, JPEG, WebP, or SVG logo.");
    if (file.size > LOGO_MAX_BYTES) return void toast.error("Logo is too large", { description: "Keep it under about 350 KB." });
    const reader = new FileReader();
    reader.onload = () => set("logoDataUrl", String(reader.result));
    reader.onerror = () => toast.error("Couldn't read that image.");
    reader.readAsDataURL(file);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-end gap-2">
        <Button variant="accent" onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />} Save brand kit
        </Button>
      </div>
      <div className="grid gap-6 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Identity</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="kit-name">Kit name</Label>
                  <Input id="kit-name" value={kit.name} maxLength={100} onChange={(e) => set("name", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kit-company">Company name</Label>
                  <Input id="kit-company" value={kit.companyName} maxLength={200} placeholder="Northwind Studio" onChange={(e) => set("companyName", e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Logo</Label>
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-32 items-center justify-center overflow-hidden rounded-md border bg-white">
                    {kit.logoDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- user-supplied data URL
                      <img src={kit.logoDataUrl} alt="Logo preview" className="max-h-12 max-w-[7rem] object-contain" />
                    ) : (
                      <span className="text-xs text-muted-foreground">No logo</span>
                    )}
                  </div>
                  <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ""; }} />
                  <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}><ImagePlus /> {kit.logoDataUrl ? "Replace" : "Upload logo"}</Button>
                  {kit.logoDataUrl && <Button variant="ghost" size="sm" onClick={() => set("logoDataUrl", null)}>Remove</Button>}
                </div>
                <p className="text-xs text-muted-foreground">PNG, JPEG, WebP, or SVG up to ~350 KB.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Colors &amp; type</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <ColorField id="c-primary" label="Primary" value={kit.primaryColor} onChange={(v) => set("primaryColor", v)} />
                <ColorField id="c-accent" label="Accent" value={kit.accentColor} onChange={(v) => set("accentColor", v)} />
                <ColorField id="c-text" label="Text" value={kit.textColor} onChange={(v) => set("textColor", v)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="f-head">Heading font</Label>
                  <NativeSelect id="f-head" value={kit.headingFont} onChange={(e) => set("headingFont", e.target.value)}>{Object.entries(DOC_FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="f-body">Body font</Label>
                  <NativeSelect id="f-body" value={kit.bodyFont} onChange={(e) => set("bodyFont", e.target.value)}>{Object.entries(DOC_FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</NativeSelect>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Page defaults</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2 sm:max-w-[200px]">
                <Label htmlFor="page-size">Page size</Label>
                <NativeSelect id="page-size" value={kit.defaultPageSize} onChange={(e) => set("defaultPageSize", e.target.value as "A4" | "Letter")}><option value="A4">A4</option><option value="Letter">US Letter</option></NativeSelect>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {(["top", "right", "bottom", "left"] as const).map((side) => (
                  <div key={side} className="space-y-2">
                    <Label htmlFor={`m-${side}`} className="capitalize">{side} margin (mm)</Label>
                    <Input id={`m-${side}`} type="number" min={5} max={60} value={kit.defaultMargins[side]} onChange={(e) => set("defaultMargins", { ...kit.defaultMargins, [side]: Math.min(60, Math.max(5, Number(e.target.value) || 0)) })} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Header &amp; footer presets</CardTitle>
              <CardDescription>
                {isPro ? "Create presets from a document's settings panel (“Save preset”). Manage them here." : "Reusable header and footer presets are part of Pro."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {kit.headerPresets.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No presets yet.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {kit.headerPresets.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{[p.header.left, p.header.center, p.header.right].filter(Boolean).join(" · ") || "No header text"}</p>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete preset ${p.name}`} onClick={() => set("headerPresets", kit.headerPresets.filter((x) => x.id !== p.id))}>
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">Preview</p>
          <div className="aspect-[3/4] rounded-md border bg-white p-6 shadow-sm" style={{ color: kit.textColor, fontFamily: fontStack(kit.bodyFont) }}>
            <div className="flex items-center justify-between border-b pb-2 text-[9px] text-muted-foreground">
              {kit.logoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- user-supplied data URL
                <img src={kit.logoDataUrl} alt="" className="h-5 object-contain" />
              ) : (
                <span>{kit.companyName || "Your company"}</span>
              )}
              <span>Proposal</span>
            </div>
            <h3 className="mt-5 text-xl leading-tight" style={{ fontFamily: fontStack(kit.headingFont), color: kit.primaryColor }}>Project proposal</h3>
            <div className="mt-2 h-0.5 w-10" style={{ background: kit.accentColor }} />
            <div className="mt-4 space-y-1.5">
              {[100, 94, 98, 62].map((w, i) => <div key={i} className="h-1.5 rounded bg-black/10" style={{ width: `${w}%` }} />)}
            </div>
            <p className="mt-5 text-[11px] font-semibold" style={{ color: kit.accentColor, fontFamily: fontStack(kit.headingFont) }}>Scope of work</p>
          </div>
        </aside>
      </div>
    </>
  );
}