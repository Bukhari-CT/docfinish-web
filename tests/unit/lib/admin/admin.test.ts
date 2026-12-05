import { describe, expect, it } from "vitest";
import { adminUsersQuery, DEFAULT_ADMIN_FILTERS, formatCents, isAdmin, totalPages } from "@/lib/admin";

describe("adminUsersQuery", () => {
  it("always sends paging and omits empty filters", () => {
    expect(adminUsersQuery(DEFAULT_ADMIN_FILTERS)).toBe("?page=1&pageSize=25");
  });

  it("includes trimmed search and filters", () => {
    const query = adminUsersQuery({ q: "  ada@x.com ", plan: "pro", role: "admin", page: 2, pageSize: 50 });
    const params = new URLSearchParams(query);
    expect(params.get("q")).toBe("ada@x.com");
    expect(params.get("plan")).toBe("pro");
    expect(params.get("role")).toBe("admin");
    expect(params.get("page")).toBe("2");
    expect(params.get("pageSize")).toBe("50");
  });

  it("encodes special characters", () => {
    expect(adminUsersQuery({ ...DEFAULT_ADMIN_FILTERS, q: "a&b=c" })).toContain("q=a%26b%3Dc");
  });

  it("clamps page and page size to valid ranges", () => {
    const params = new URLSearchParams(adminUsersQuery({ ...DEFAULT_ADMIN_FILTERS, page: 0, pageSize: 5000 }));
    expect(params.get("page")).toBe("1");
    expect(params.get("pageSize")).toBe("100");
  });
});

describe("totalPages", () => {
  it("rounds up and never returns less than one", () => {
    expect(totalPages(0, 25)).toBe(1);
    expect(totalPages(25, 25)).toBe(1);
    expect(totalPages(26, 25)).toBe(2);
  });
});

describe("formatCents", () => {
  it("formats cents as dollars", () => {
    expect(formatCents(0)).toBe("$0.00");
    expect(formatCents(12345)).toBe("$123.45");
  });
});

describe("isAdmin", () => {
  it("is true only for the admin role", () => {
    expect(isAdmin({ role: "admin" })).toBe(true);
    expect(isAdmin({ role: "user" })).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });
});
