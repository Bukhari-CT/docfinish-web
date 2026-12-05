"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState, PageHeader } from "@/components/app/page-header";
import { useGate } from "@/components/providers/gate-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage } from "@/lib/api/client";
import type { SavedBrandKit } from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import { BRAND_KITS_KEY, brandKitQuotaState, describePage } from "@/lib/brand-kits";
import { DOC_FONTS } from "@/lib/fonts";
import { formatDate } from "@/lib/utils";

function ColorDot({ color, label }: { color: string; label: string }) {
  return <span className="size-5 rounded-full border" style={{ background: color }} title={`${label} ${color.toUpperCase()}`} aria-label={`${label} ${color}`} />;
}

export function BrandKitContainer() {
  const { isPro, status } = useSession();
  const gate = useGate();
  const qc = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<SavedBrandKit | null>(null);
  const q = useQuery({ queryKey: BRAND_KITS_KEY, queryFn: () => api.brandKits.list(), enabled: status === "authenticated" });

  const remove = useMutation({
    mutationFn: (id: string) => api.brandKits.remove(id),
    onSuccess: (_res, id) => {
      setDeleteTarget(null);
      void qc.invalidateQueries({ queryKey: BRAND_KITS_KEY });
      toast.success("Brand kit deleted");
    },
    onError: (e) => toast.error("Couldn't delete brand kit", { description: errorMessage(e) }),
  });

  if (q.isPending) return <Skeleton className="h-96" role="status" aria-label="Loading brand kits" />;
  if (q.isError) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;

  const kits = q.data.brandKits;
  const quota = brandKitQuotaState(q.data.quota);

  function showUpgrade() {
    gate.requireUpgrade({
      title: "Free includes one brand kit",
      reason: "Upgrade to Pro to save multiple brand kits, for example one per client.",
      quota: { limit: quota.limit ?? 1, used: quota.used },
    });
  }

  return (
    <>
      <PageHeader
        title="Brand kits"
        description={isPro ? "Save a kit per client or product. Apply any of them from a document's settings panel." : "Save your logo, colors and fonts once and apply them to any document. Free includes one brand kit."}
        actions={
          quota.canCreate ? (
            <Button asChild variant="accent">
              <Link href="/brand-kit/new">
                <Plus /> New brand kit
              </Link>
            </Button>
          ) : (
            <Button variant="accent" onClick={showUpgrade}>
              <Lock /> New brand kit
            </Button>
          )
        }
      />

      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl text-navy">Your brand kits</h2>
        <span className="text-xs text-muted-foreground">{quota.label}</span>
      </div>

      {kits.length === 0 ? (
        <div className="mb-8 rounded-xl border border-dashed bg-white p-8 text-center">
          <h3 className="font-medium text-ink">No brand kits yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Save your logo, colors and fonts once, then apply them to any document.</p>
          <Button asChild variant="accent" className="mt-4">
            <Link href="/brand-kit/new">
              <Plus /> Create your first brand kit
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mb-8 overflow-x-auto rounded-xl border bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">Kit</th>
                <th className="px-4 py-2.5 font-medium">Logo</th>
                <th className="px-4 py-2.5 font-medium">Colors</th>
                <th className="px-4 py-2.5 font-medium">Fonts</th>
                <th className="px-4 py-2.5 font-medium">Page</th>
                <th className="px-4 py-2.5 font-medium">Presets</th>
                <th className="px-4 py-2.5 font-medium">Updated</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {kits.map((k) => (
                <tr key={k.id}>
                  <td className="px-4 py-3">
                    <Link href={`/brand-kit/${k.id}`} className="block max-w-[11rem] truncate font-medium hover:underline">
                      {k.name}
                    </Link>
                    <span className="block max-w-[11rem] truncate text-xs text-muted-foreground">{k.companyName || "No company name"}</span>
                  </td>
                  <td className="px-4 py-3">
                    {k.logoDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- user-supplied data URL
                      <img src={k.logoDataUrl} alt={`${k.name} logo`} className="h-7 max-w-[5rem] object-contain" />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <ColorDot color={k.primaryColor} label="Primary" />
                      <ColorDot color={k.accentColor} label="Accent" />
                      <ColorDot color={k.textColor} label="Text" />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="block whitespace-nowrap">{DOC_FONTS[k.headingFont as keyof typeof DOC_FONTS]?.label ?? k.headingFont}</span>
                    <span className="block text-xs whitespace-nowrap">Body: {DOC_FONTS[k.bodyFont as keyof typeof DOC_FONTS]?.label ?? k.bodyFont}</span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{describePage(k)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{k.headerPresets.length || "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(k.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="icon-sm">
                        <Link href={`/brand-kit/${k.id}`} aria-label={`Edit ${k.name}`}>
                          <Pencil />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${k.name}`} onClick={() => setDeleteTarget(k)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isPro && quota.limit !== null && !quota.canCreate && (
        <p className="mb-6 rounded-lg border border-[#e8d9ad] bg-[#fdf8ea] px-4 py-3 text-sm text-[#6b4f12]">
          You&apos;re using your free brand kit. <a href="/billing" className="font-semibold underline">Upgrade to Pro</a> for multiple brand kits and header/footer presets.
        </p>
      )}

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{deleteTarget?.name}”?</DialogTitle>
            <DialogDescription>Documents that already use it keep their logo, colors and fonts. You just won&apos;t be able to apply this kit again.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Keep it</Button>
            <Button variant="destructive" onClick={() => deleteTarget && remove.mutate(deleteTarget.id)} disabled={remove.isPending}>
              {remove.isPending && <Loader2 className="animate-spin" />} Delete brand kit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}