import { Loader2 } from "lucide-react";
import { Field } from "@/components/settings/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MIN_PASSWORD_LENGTH, type PasswordDraft } from "@/lib/profile";

export function PasswordForm({
  draft,
  errors,
  saving,
  onChange,
  onSubmit,
}: {
  draft: PasswordDraft;
  errors: Partial<Record<keyof PasswordDraft, string>>;
  saving: boolean;
  onChange: (key: keyof PasswordDraft, value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      noValidate
      className="max-w-sm space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Field label="Current password" error={errors.current}>
        {(p) => (
          <Input
            {...p}
            type="password"
            autoComplete="current-password"
            value={draft.current}
            maxLength={128}
            onChange={(e) => onChange("current", e.target.value)}
          />
        )}
      </Field>
      <Field label="New password" error={errors.next} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
        {(p) => (
          <Input
            {...p}
            type="password"
            autoComplete="new-password"
            value={draft.next}
            maxLength={128}
            onChange={(e) => onChange("next", e.target.value)}
          />
        )}
      </Field>
      <Field label="Confirm new password" error={errors.confirm}>
        {(p) => (
          <Input
            {...p}
            type="password"
            autoComplete="new-password"
            value={draft.confirm}
            maxLength={128}
            onChange={(e) => onChange("confirm", e.target.value)}
          />
        )}
      </Field>
      <div>
        <Button type="submit" disabled={saving || !draft.current || !draft.next || !draft.confirm}>
          {saving && <Loader2 className="animate-spin" />} Update password
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">You&apos;ll stay signed in here. Other devices are signed out.</p>
      </div>
    </form>
  );
}
