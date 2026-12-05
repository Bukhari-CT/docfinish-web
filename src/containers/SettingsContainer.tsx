"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { api, errorMessage, isApiError } from "@/lib/api/client";
import type { UpdateProfileBody, User } from "@/lib/api/types";
import { ME_KEY, useSession } from "@/lib/auth/session";
import {
  draftFromUser,
  profileChanges,
  validatePasswordChange,
  validateProfile,
  type PasswordDraft,
  type ProfileDraft,
  type ProfileErrors,
} from "@/lib/profile";
import { formatDate } from "@/lib/utils";

function ProfileSection({ user }: { user: User }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromUser(user));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const changes = profileChanges(draft, user);
  const dirty = Object.keys(changes).length > 0;

  const save = useMutation({
    mutationFn: (body: UpdateProfileBody) => api.auth.updateProfile(body),
    onSuccess: ({ user: saved }) => {
      setDraft(draftFromUser(saved));
      toast.success("Profile saved");
      void qc.invalidateQueries({ queryKey: ME_KEY });
    },
    onError: (e) => toast.error("Couldn't save your profile", { description: errorMessage(e) }),
  });

  return (
    <ProfileForm
      draft={draft}
      errors={errors}
      dirty={dirty}
      saving={save.isPending}
      onChange={(key, value) => {
        setDraft((d) => ({ ...d, [key]: value }));
        setErrors((er) => ({ ...er, [key]: undefined }));
      }}
      onReset={() => {
        setDraft(draftFromUser(user));
        setErrors({});
      }}
      onSubmit={() => {
        const found = validateProfile(draft);
        setErrors(found);
        if (Object.keys(found).length === 0 && dirty) save.mutate(changes);
      }}
    />
  );
}

function hasIssueFor(details: Record<string, unknown>, field: string): boolean {
  const issues = details.issues;
  return Array.isArray(issues) && issues.some((i) => typeof i === "object" && i !== null && (i as { field?: unknown }).field === field);
}

const EMPTY_PASSWORD: PasswordDraft = { current: "", next: "", confirm: "" };

function PasswordSection() {
  const [draft, setDraft] = useState<PasswordDraft>(EMPTY_PASSWORD);
  const [errors, setErrors] = useState<Partial<Record<keyof PasswordDraft, string>>>({});

  const change = useMutation({
    mutationFn: () => api.auth.changePassword({ currentPassword: draft.current, newPassword: draft.next }),
    onSuccess: () => {
      setDraft(EMPTY_PASSWORD);
      setErrors({});
      toast.success("Password updated", { description: "Other devices have been signed out." });
    },
    onError: (e) => {
      if (isApiError(e) && hasIssueFor(e.details, "currentPassword")) {
        setErrors({ current: "That isn't your current password" });
        return;
      }
      toast.error("Couldn't update your password", { description: errorMessage(e) });
    },
  });

  return (
    <PasswordForm
      draft={draft}
      errors={errors}
      saving={change.isPending}
      onChange={(key, value) => {
        setDraft((d) => ({ ...d, [key]: value }));
        setErrors((er) => ({ ...er, [key]: undefined }));
      }}
      onSubmit={() => {
        const found = validatePasswordChange(draft);
        setErrors(found);
        if (Object.keys(found).length === 0) change.mutate();
      }}
    />
  );
}

function SettingsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const { user, me, isPro } = useSession();

  const googleResult = params.get("google");
  useEffect(() => {
    if (!googleResult) return;
    if (googleResult === "connected") toast.success("Google account connected");
    else if (googleResult === "not_configured")
      toast.message("Google export isn't active yet", { description: "It activates once Google credentials are added to this workspace." });
    else toast.error("Couldn't connect Google", { description: "The authorization didn't complete. Please try again." });
    void qc.invalidateQueries({ queryKey: ME_KEY });
    router.replace("/settings");
  }, [googleResult, qc, router]);

  const disconnect = useMutation({
    mutationFn: () => api.google.disconnect(),
    onSuccess: () => {
      toast.success("Google account disconnected");
      void qc.invalidateQueries({ queryKey: ME_KEY });
    },
    onError: (e) => toast.error("Couldn't disconnect", { description: errorMessage(e) }),
  });

  const google = me?.google;

  return (
    <>
      <PageHeader title="Settings" description="Your profile, sign-in and connected services." />
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Your details. Only the name is required.</CardDescription>
          </CardHeader>
          <CardContent>
            {user ? <ProfileSection key={JSON.stringify(user.profile) + user.name} user={user} /> : <Skeleton className="h-64" />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="mt-0.5 flex items-center gap-2">
                  {user?.email}
                  <Badge variant={user?.emailVerified ? "success" : "secondary"}>{user?.emailVerified ? "Verified" : "Unverified"}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Plan</dt>
                <dd className="mt-0.5">{isPro ? "Pro" : "Free"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Member since</dt>
                <dd className="mt-0.5">{formatDate(user?.createdAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>Change the password you use to sign in.</CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordSection />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>Google Docs</CardTitle>
              {!isPro && <Badge variant="pro">Pro</Badge>}
            </div>
            <CardDescription>
              Export documents as editable Google Docs. DocFinish only gets access to files it creates in your Drive.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!google ? null : !google.configured ? (
              <div className="flex items-start gap-2 rounded-lg border border-[#ecd9ab] bg-[#fdf8ea] p-3 text-sm text-[#6b4f12]">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <p>
                  Google Docs export isn&apos;t active yet. It turns on once Google credentials are connected to this workspace. PDF export
                  is unaffected.
                </p>
              </div>
            ) : google.connected ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="size-4 text-success" /> Connected as <strong>{google.email}</strong>
                </p>
                <Button variant="outline" size="sm" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>
                  {disconnect.isPending && <Loader2 className="animate-spin" />} Disconnect
                </Button>
              </div>
            ) : isPro ? (
              <Button asChild variant="accent">
                <a href={api.google.connectUrl()}>Connect Google account</a>
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">Upgrade to Pro to connect Google and export editable Docs.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export function SettingsContainer() {
  return (
    <Suspense>
      <SettingsInner />
    </Suspense>
  );
}
