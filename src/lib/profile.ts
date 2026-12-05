import type { PageSize, UpdateProfileBody, User } from "@/lib/api/types";

export interface ProfileDraft {
  name: string;
  company: string;
  jobTitle: string;
  phone: string;
  website: string;
  timezone: string;
  pageSize: PageSize | "";
}

export type ProfileErrors = Partial<Record<keyof ProfileDraft, string>>;

export const MIN_PASSWORD_LENGTH = 8;

export function draftFromUser(user: User): ProfileDraft {
  return {
    name: user.name ?? "",
    company: user.profile.company ?? "",
    jobTitle: user.profile.jobTitle ?? "",
    phone: user.profile.phone ?? "",
    website: user.profile.website ?? "",
    timezone: user.profile.timezone ?? "",
    pageSize: user.profile.pageSize ?? "",
  };
}

export function normalizeWebsite(value: string): string {
  const v = value.trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

export function validateProfile(draft: ProfileDraft): ProfileErrors {
  const errors: ProfileErrors = {};
  if (!draft.name.trim()) errors.name = "Enter your name";
  if (draft.phone.trim() && !/^[0-9+()\-.\s]+$/.test(draft.phone.trim())) errors.phone = "Use digits, spaces, + ( ) - only";
  const site = normalizeWebsite(draft.website);
  if (site) {
    try {
      const host = new URL(site).hostname;
      if (!host.includes(".")) errors.website = "Enter a full address, like example.com";
    } catch {
      errors.website = "Enter a valid web address";
    }
  }
  return errors;
}

export function profileChanges(draft: ProfileDraft, user: User): UpdateProfileBody {
  const before = draftFromUser(user);
  const body: UpdateProfileBody = {};
  if (draft.name.trim() !== before.name) body.name = draft.name.trim();
  for (const key of ["company", "jobTitle", "phone", "timezone"] as const) {
    const next = draft[key].trim();
    if (next !== before[key]) body[key] = next === "" ? null : next;
  }
  const site = normalizeWebsite(draft.website);
  if (site !== before.website) body.website = site === "" ? null : site;
  if (draft.pageSize !== before.pageSize) body.pageSize = draft.pageSize === "" ? null : draft.pageSize;
  return body;
}

export interface PasswordDraft {
  current: string;
  next: string;
  confirm: string;
}

export function validatePasswordChange(d: PasswordDraft): Partial<Record<keyof PasswordDraft, string>> {
  const errors: Partial<Record<keyof PasswordDraft, string>> = {};
  if (!d.current) errors.current = "Enter your current password";
  if (d.next.length < MIN_PASSWORD_LENGTH) errors.next = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  else if (d.next === d.current) errors.next = "Choose a different password";
  if (d.confirm !== d.next) errors.confirm = "Passwords don't match";
  return errors;
}
