import { Loader2 } from "lucide-react";
import { useMemo } from "react";
import { Field } from "@/components/settings/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import type { PageSize } from "@/lib/api/types";
import type { ProfileDraft, ProfileErrors } from "@/lib/profile";

function timezones(current: string): string[] {
  const list = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return current && !list.includes(current) ? [current, ...list] : list;
}

export function ProfileForm({
  draft,
  errors,
  dirty,
  saving,
  onChange,
  onSubmit,
  onReset,
}: {
  draft: ProfileDraft;
  errors: ProfileErrors;
  dirty: boolean;
  saving: boolean;
  onChange: <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void;
  onSubmit: () => void;
  onReset: () => void;
}) {
  const zones = useMemo(() => timezones(draft.timezone), [draft.timezone]);
  const browserZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          {(p) => (
            <Input {...p} value={draft.name} maxLength={100} autoComplete="name" onChange={(e) => onChange("name", e.target.value)} />
          )}
        </Field>
        <Field label="Job title">
          {(p) => (
            <Input
              {...p}
              value={draft.jobTitle}
              maxLength={120}
              autoComplete="organization-title"
              onChange={(e) => onChange("jobTitle", e.target.value)}
            />
          )}
        </Field>
        <Field label="Company">
          {(p) => (
            <Input
              {...p}
              value={draft.company}
              maxLength={120}
              autoComplete="organization"
              onChange={(e) => onChange("company", e.target.value)}
            />
          )}
        </Field>
        <Field label="Website" error={errors.website}>
          {(p) => (
            <Input
              {...p}
              type="url"
              inputMode="url"
              placeholder="example.com"
              value={draft.website}
              maxLength={255}
              autoComplete="url"
              onChange={(e) => onChange("website", e.target.value)}
            />
          )}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => (
            <Input
              {...p}
              type="tel"
              value={draft.phone}
              maxLength={40}
              autoComplete="tel"
              onChange={(e) => onChange("phone", e.target.value)}
            />
          )}
        </Field>
        <Field label="Timezone" hint="Used to show dates in your local time.">
          {(p) => (
            <NativeSelect {...p} value={draft.timezone} onChange={(e) => onChange("timezone", e.target.value)}>
              <option value="">Automatic{browserZone ? ` (${browserZone})` : ""}</option>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Default page size">
          {(p) => (
            <NativeSelect {...p} value={draft.pageSize} onChange={(e) => onChange("pageSize", e.target.value as PageSize | "")}>
              <option value="">No preference</option>
              <option value="A4">A4</option>
              <option value="Letter">US Letter</option>
            </NativeSelect>
          )}
        </Field>
      </div>
      <div className="mt-6 flex items-center gap-2">
        <Button type="submit" disabled={!dirty || saving}>
          {saving && <Loader2 className="animate-spin" />} Save changes
        </Button>
        {dirty && !saving && (
          <Button type="button" variant="ghost" onClick={onReset}>
            Discard
          </Button>
        )}
      </div>
    </form>
  );
}
