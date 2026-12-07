import type { Element, ElementContent } from "hast";

export type ChartType = "bar" | "line" | "pie";

export interface ChartSpec {
  type: ChartType;
  title: string;
  labels: string[];
  series: { name: string; values: number[] }[];
}

export const CHART_PALETTE = ["var(--df-accent, #2f5fb3)", "#d9822b", "#2f9e77", "#8b5cc2", "#c2415b", "#4a90a4"];

const W = 560;
const H = 280;

export function parseChart(source: string): ChartSpec | null {
  const lines = source.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let type: ChartType = "bar";
  let title = "";
  let i = 0;
  for (; i < lines.length; i++) {
    const kv = /^(type|title)\s*:\s*(.*)$/i.exec(lines[i]);
    if (!kv) break;
    if (kv[1].toLowerCase() === "type") {
      const t = kv[2].trim().toLowerCase();
      if (t === "bar" || t === "line" || t === "pie") type = t;
    } else {
      title = kv[2].trim();
    }
  }
  const rows = lines.slice(i).map((l) => l.split(/\s*[,\t|]\s*/).map((c) => c.trim()));
  if (rows.length < 2 || rows[0].length < 2) return null;
  const header = rows[0];
  const body = rows.slice(1).filter((r) => r.length >= 2);
  if (body.length === 0) return null;
  const series = header.slice(1).map((name, s) => ({
    name,
    values: body.map((r) => {
      const n = Number(r[s + 1]?.replace(/[$€£%\s]/g, ""));
      return Number.isFinite(n) ? n : 0;
    }),
  }));
  return { type, title, labels: body.map((r) => r[0]), series };
}

type Props = Record<string, string | number | boolean | string[]>;

function node(tagName: string, properties: Props = {}, children: ElementContent[] = []): Element {
  return { type: "element", tagName, properties, children };
}

function text(value: string): ElementContent {
  return { type: "text", value };
}

function niceMax(max: number): number {
  if (max <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(max)));
  const f = max / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nice * exp;
}

function fmt(n: number): string {
  if (Math.abs(n) >= 1000) return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  return String(Math.round(n * 100) / 100);
}

const color = (i: number) => CHART_PALETTE[i % CHART_PALETTE.length];
const fillStyle = (i: number) => `fill:${color(i)}`;
const strokeStyle = (i: number) => `stroke:${color(i)}`;

function legend(names: string[], x: number, y: number): Element[] {
  return names.map((name, i) =>
    node("g", { transform: `translate(${x},${y + i * 18})` }, [
      node("rect", { width: 10, height: 10, rx: 2, style: fillStyle(i) }),
      node("text", { x: 16, y: 9, fontSize: 11, fill: "#444" }, [text(name)]),
    ]),
  );
}

function axes(spec: ChartSpec, left: number, top: number, w: number, h: number, max: number): Element[] {
  const out: Element[] = [];
  for (let t = 0; t <= 4; t++) {
    const v = (max / 4) * t;
    const y = top + h - (h / 4) * t;
    out.push(
      node("line", { x1: left, x2: left + w, y1: y, y2: y, stroke: "#e2e0d8", strokeWidth: 1 }),
      node("text", { x: left - 6, y: y + 3, fontSize: 10, textAnchor: "end", fill: "#666" }, [text(fmt(v))]),
    );
  }
  const step = w / spec.labels.length;
  spec.labels.forEach((label, i) => {
    out.push(
      node("text", { x: left + step * i + step / 2, y: top + h + 16, fontSize: 10, textAnchor: "middle", fill: "#444" }, [
        text(label.length > 14 ? `${label.slice(0, 13)}…` : label),
      ]),
    );
  });
  return out;
}

function bars(spec: ChartSpec): Element[] {
  const left = 44;
  const top = 12;
  const legendW = spec.series.length > 1 ? 110 : 0;
  const w = W - left - 12 - legendW;
  const h = H - top - 34;
  const max = niceMax(Math.max(...spec.series.flatMap((s) => s.values), 0));
  const step = w / spec.labels.length;
  const group = step * 0.7;
  const bw = group / spec.series.length;
  const out = axes(spec, left, top, w, h, max);
  spec.series.forEach((s, si) => {
    s.values.forEach((v, i) => {
      const bh = Math.max(0, (v / max) * h);
      out.push(
        node("rect", {
          x: left + step * i + (step - group) / 2 + bw * si,
          y: top + h - bh,
          width: Math.max(1, bw - 2),
          height: bh,
          rx: 2,
          style: fillStyle(si),
        }),
      );
    });
  });
  if (legendW) out.push(...legend(spec.series.map((s) => s.name), left + w + 14, top));
  return out;
}

function lines(spec: ChartSpec): Element[] {
  const left = 44;
  const top = 12;
  const legendW = spec.series.length > 1 ? 110 : 0;
  const w = W - left - 12 - legendW;
  const h = H - top - 34;
  const max = niceMax(Math.max(...spec.series.flatMap((s) => s.values), 0));
  const step = w / spec.labels.length;
  const out = axes(spec, left, top, w, h, max);
  spec.series.forEach((s, si) => {
    const pts = s.values.map((v, i) => [left + step * i + step / 2, top + h - (v / max) * h] as const);
    out.push(
      node("polyline", {
        points: pts.map((p) => `${p[0]},${p[1]}`).join(" "),
        fill: "none",
        strokeWidth: 2.2,
        strokeLinejoin: "round",
        style: strokeStyle(si),
      }),
      ...pts.map((p) => node("circle", { cx: p[0], cy: p[1], r: 3.2, style: fillStyle(si) })),
    );
  });
  if (legendW) out.push(...legend(spec.series.map((s) => s.name), left + w + 14, top));
  return out;
}

function pie(spec: ChartSpec): Element[] {
  const values = spec.series[0].values.map((v) => Math.max(0, v));
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const cx = 130;
  const cy = H / 2;
  const r = 105;
  const out: Element[] = [];
  let angle = -Math.PI / 2;
  values.forEach((v, i) => {
    const share = v / total;
    if (share <= 0) return;
    if (share >= 0.9999) {
      out.push(node("circle", { cx, cy, r, style: fillStyle(i) }));
      return;
    }
    const a2 = angle + share * Math.PI * 2;
    const large = share > 0.5 ? 1 : 0;
    const p = (a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    out.push(node("path", { d: `M${cx},${cy} L${p(angle)} A${r},${r} 0 ${large} 1 ${p(a2)} Z`, stroke: "#fff", strokeWidth: 1.5, style: fillStyle(i) }));
    angle = a2;
  });
  const entries = spec.labels.map((label, i) => `${label} (${Math.round((values[i] / total) * 100)}%)`);
  out.push(...legend(entries, 270, Math.max(12, cy - (entries.length * 18) / 2)));
  return out;
}

export function chartElement(spec: ChartSpec): Element {
  const body = spec.type === "pie" ? pie(spec) : spec.type === "line" ? lines(spec) : bars(spec);
  const svg = node(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      ariaLabel: spec.title || "Chart",
      preserveAspectRatio: "xMidYMid meet",
      fontFamily: "inherit",
    },
    body,
  );
  const children: ElementContent[] = [];
  if (spec.title) children.push(node("figcaption", { className: ["df-chart-title"] }, [text(spec.title)]));
  children.push(svg);
  return node("figure", { className: ["df-chart"] }, children);
}
