export const COLUMNS_START = "DFCOLUMNSSTARTSENTINEL";
export const COLUMNS_SEP = "DFCOLUMNSSEPSENTINEL";
export const COLUMNS_END = "DFCOLUMNSENDSENTINEL";

const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})/;
const START_RE = /^:::\s*columns\s*$/i;
const END_RE = /^:::\s*$/;
const SEP_RE = /^\+\+\+\s*$/;

export function normalizeColumns(markdown: string): string {
  const lines = markdown.split("\n");
  const out: string[] = [];
  let fence: string | null = null;
  let open = false;
  for (const line of lines) {
    const m = FENCE_RE.exec(line);
    if (m) {
      if (fence === null) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      out.push(line);
      continue;
    }
    if (fence !== null) {
      out.push(line);
      continue;
    }
    if (!open && START_RE.test(line)) {
      open = true;
      out.push("", COLUMNS_START, "");
    } else if (open && SEP_RE.test(line)) {
      out.push("", COLUMNS_SEP, "");
    } else if (open && END_RE.test(line)) {
      open = false;
      out.push("", COLUMNS_END, "");
    } else {
      out.push(line);
    }
  }
  if (open) out.push("", COLUMNS_END, "");
  return out.join("\n");
}
