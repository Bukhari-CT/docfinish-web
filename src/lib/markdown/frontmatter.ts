export interface FrontMatter {
  body: string;
  meta: Record<string, string>;
}

const FRONT_MATTER = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;

export function parseFrontMatter(markdown: string): FrontMatter {
  const match = FRONT_MATTER.exec(markdown);
  if (!match) return { body: markdown, meta: {} };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*?)\s*$/.exec(line);
    if (kv) meta[kv[1].toLowerCase()] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { body: markdown.slice(match[0].length), meta };
}

export function isTruthy(value: string | undefined): boolean {
  return value !== undefined && /^(true|yes|on|1)$/i.test(value);
}

export function setFrontMatterKey(markdown: string, key: string, value: string | null): string {
  const match = FRONT_MATTER.exec(markdown);
  const lines = match ? match[1].split(/\r?\n/) : [];
  const rest = match ? markdown.slice(match[0].length) : markdown;
  const keyRe = new RegExp(`^${key}\\s*:`, "i");
  const filtered = lines.filter((l) => !keyRe.test(l));
  if (value !== null) filtered.push(`${key}: ${value}`);
  if (filtered.length === 0) return match ? rest.replace(/^\s*\n/, "") : rest;
  return `---\n${filtered.join("\n")}\n---\n\n${rest.replace(/^\s*\n/, "")}`;
}
