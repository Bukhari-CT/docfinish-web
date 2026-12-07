import { expect, test } from "@playwright/test";
import { preview, setEditorMarkdown } from "./helpers";

const TOOL_URL = "/tools/markdown-viewer";

test.describe("markdown extensions and editor modes", () => {
  test("renders callouts, badges, columns, charts and a contents list with page numbers", async ({ page }) => {
    await page.goto(TOOL_URL);
    await setEditorMarkdown(
      page,
      [
        "---",
        "numbered: true",
        "---",
        "",
        "# Report",
        "",
        "[TOC]",
        "",
        "## Overview",
        "",
        "> [!WARNING]",
        "> Back up first. {blocked}",
        "",
        ":::columns",
        "Left side",
        "",
        "+++",
        "Right side",
        ":::",
        "",
        "```chart",
        "type: bar",
        "title: Sales",
        "Quarter, Revenue",
        "Q1, 10",
        "Q2, 20",
        "```",
        "",
      ].join("\n"),
    );
    const p = preview(page);
    await expect(p.locator("blockquote.df-callout-warning")).toBeVisible();
    await expect(p.locator(".df-badge-blocked")).toHaveText("Blocked");
    await expect(p.locator(".df-columns .df-column")).toHaveCount(2);
    await expect(p.locator("figure.df-chart svg")).toBeVisible();
    await expect(p.locator("ul.df-toc a").first()).toContainText("1 Overview");
    await expect(p.locator(".df-toc-page").first()).toHaveText(/^\d+$/);
  });

  test("toolbar formats the selection in Markdown mode", async ({ page }) => {
    await page.goto(TOOL_URL);
    await setEditorMarkdown(page, "plain");
    await page.locator(".cm-content").first().click();
    await page.keyboard.press("Control+A");
    await page.getByRole("button", { name: "Bold" }).click();
    await expect(preview(page).locator("strong").first()).toHaveText("plain");
    await page.getByRole("button", { name: "Insert" }).click();
    await page.getByRole("menuitem", { name: "Table of contents" }).click();
    await expect(page.locator(".cm-content").first()).toContainText("[TOC]");
  });

  test("visual mode edits, inserts custom blocks and round-trips to Markdown", async ({ page }) => {
    await page.goto(TOOL_URL);
    await setEditorMarkdown(page, "# Title\n\nHello & welcome\n\n> [!NOTE]\n> keep me\n");
    await page.getByRole("tab", { name: "Visual" }).click();
    const visual = page.locator(".ProseMirror");
    await expect(visual).toContainText("Hello & welcome");
    await expect(page.locator(".df-raw-block")).toContainText("keep me");

    await visual.getByText("Hello & welcome").click();
    await page.keyboard.press("End");
    await page.keyboard.type(" friends");
    await page.getByRole("button", { name: "Insert" }).click();
    await page.getByRole("menuitem", { name: "Bar chart" }).click();
    await expect(page.locator(".df-raw-block svg").first()).toBeVisible();
    await expect(preview(page)).toContainText("welcome friends");
    await expect(preview(page).locator("figure.df-chart")).toBeVisible();

    await page.getByRole("tab", { name: "Markdown" }).click();
    const source = page.locator(".cm-content").first();
    await expect(source).toContainText("Hello & welcome friends");
    await expect(source).toContainText("> [!NOTE]");
    await expect(source).toContainText("```chart");
    await expect(source).not.toContainText("&amp;");
  });

  test("syntax help lists the new features", async ({ page }) => {
    await page.goto(TOOL_URL);
    await page.getByRole("button", { name: "Syntax help" }).click();
    await expect(page.getByRole("dialog")).toContainText("Table of contents");
    await expect(page.getByRole("dialog")).toContainText(":::columns");
  });
});
