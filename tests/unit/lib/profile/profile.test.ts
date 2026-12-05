import { describe, expect, it } from "vitest";
import type { User } from "@/lib/api/types";
import { draftFromUser, normalizeWebsite, profileChanges, validatePasswordChange, validateProfile } from "@/lib/profile";

const user: User = {
  id: "u1",
  email: "a@b.com",
  name: "Ada",
  emailVerified: false,
  plan: "free",
  role: "user",
  createdAt: "2026-01-01T00:00:00.000Z",
  profile: { company: "Acme", jobTitle: null, phone: null, website: "https://acme.com", timezone: null, pageSize: "A4" },
};

describe("profile", () => {
  it("builds a draft with empty strings for missing values", () => {
    expect(draftFromUser(user)).toEqual({
      name: "Ada",
      company: "Acme",
      jobTitle: "",
      phone: "",
      website: "https://acme.com",
      timezone: "",
      pageSize: "A4",
    });
  });

  it("sends nothing when nothing changed", () => {
    expect(profileChanges(draftFromUser(user), user)).toEqual({});
  });

  it("sends only changed fields, trimming and nulling blanks", () => {
    const d = { ...draftFromUser(user), name: " Ada L ", company: "", jobTitle: " CTO ", pageSize: "Letter" as const };
    expect(profileChanges(d, user)).toEqual({ name: "Ada L", company: null, jobTitle: "CTO", pageSize: "Letter" });
  });

  it("adds https to a bare website and clears an empty one", () => {
    expect(normalizeWebsite("acme.io")).toBe("https://acme.io");
    expect(normalizeWebsite("http://acme.io")).toBe("http://acme.io");
    expect(profileChanges({ ...draftFromUser(user), website: "" }, user)).toEqual({ website: null });
  });

  it("validates name, phone and website", () => {
    const d = { ...draftFromUser(user), name: " ", phone: "call me", website: "nodots" };
    expect(Object.keys(validateProfile(d)).sort()).toEqual(["name", "phone", "website"]);
    expect(validateProfile({ ...draftFromUser(user), phone: "+92 (300) 123-4567" })).toEqual({});
  });

  it("validates a password change", () => {
    expect(validatePasswordChange({ current: "", next: "short", confirm: "x" })).toEqual({
      current: "Enter your current password",
      next: "Use at least 8 characters",
      confirm: "Passwords don't match",
    });
    expect(validatePasswordChange({ current: "oldpass123", next: "oldpass123", confirm: "oldpass123" }).next).toBe(
      "Choose a different password",
    );
    expect(validatePasswordChange({ current: "oldpass123", next: "newpass123", confirm: "newpass123" })).toEqual({});
  });
});
