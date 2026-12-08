// Open and closed models: the reader picks benchmarks, we fit one score per model from them, and the chart follows
// the best closed and the best open model by release date. The fit is the index builder's (build-index.ts): on the
// logit scale each score is the model's ability minus the test's difficulty, the way Epoch AI's Capabilities Index
// works. When enough of the models also have an ECI score, the abilities go on the ECI scale (same mean and spread
// among those models), so a gap reads in ECI points. gap-data.ts builds the extra data on the server. This file holds
// the math and the markup, so the server render and the page script draw the same thing. Every name is escaped.
import { Matrix, type Payload, type Source } from './build-index.ts';

export type Range = '1y' | '2y' | 'all';
export const RANGES: Range[] = ['1y', '2y', 'all'];
export const RANGE_LABEL: Record<Range, string> = { '1y': 'Past year', '2y': 'Past 2 years', all: 'All time' };
export const SOURCE_LABEL: Record<'all' | 'ind', string> = { all: 'Including labs’ own scores', ind: 'Independent runs only' };
/** Closed first and open second: the first two hues of the validated palette, blue and orange. */
export const CLOSED = 'var(--lab-openai)';
export const OPEN = 'var(--lab-anthropic)';
/** The ECI scale needs at least this many fitted models with an ECI score to set its mean and spread. */
export const MIN_ECI = 6;

export interface GapPreset {
  id: string;
  name: string;
  /** One sentence on how the preset was picked. */
  how: string;
  b: string[];
}
export interface GapExtra {
  v: 1;
  /** One character per model, in the payload's order: o for open weights, c for closed, - when we don't know. */
  open: string;
  /** Per model, its ECI score, or 0 when it has none. */
  eci: number[];
  presets: GapPreset[];
}
export interface State {
  b: string[];
  /** The preset the picks came from, or null once the reader changes them. */
  preset: string | null;
  src: 'all' | 'ind';
  range: Range;
}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (v: number) => Math.round(v * 10) / 10;
const f1 = (v: number) => r1(v).toFixed(1);

// ---- the URL --------------------------------------------------------------------------------------
// ?p=math, or ?t=swe-bench-pro,terminal-bench-2-0 for the reader's own picks, plus &src=ind and &range=all

const ID = /^[a-z0-9][a-z0-9-]*$/;
export function readState(search: string, fallback: State, presets: GapPreset[], known: (id: string) => boolean): State {
  const q = new URLSearchParams(search);
  const st: State = { ...fallback, b: [...fallback.b] };
  const p = presets.find((x) => x.id === q.get('p'));
  if (p) {
    st.b = [...p.b];
    st.preset = p.id;
  }
  const t = q.get('t');
  if (t) {
    st.b = [...new Set(t.split(',').filter((id) => ID.test(id) && known(id)))];
    st.preset = null;
  }
  if (q.get('src') === 'ind') st.src = 'ind';
  const r = q.get('range');
  if (r && (RANGES as string[]).includes(r)) st.range = r as Range;
  return st;
}
export function writeState(st: State, fallback: State): string {
  const q = new URLSearchParams();
  if (st.preset) {
    if (st.preset !== fallback.preset) q.set('p', st.preset);
  } else q.set('t', st.b.join(','));
  if (st.src !== fallback.src) q.set('src', st.src);
  if (st.range !== fallback.range) q.set('range', st.range);
  const s = q.toString().replace(/%2C/g, ',');
  return s ? `?${s}` : '';
}

// ---- the fit ----------------------------------------------------------------------------------------

export interface Point {
  /** The model's index in the payload. */
  m: number;
  day: string;
  v: number;
  open: boolean;
  /** How many of the picked tests it has a score on. */
  has: number;
}
export interface Line {
  /** Each new best, by release date, inside the range. */
  steps: Point[];
  /** The best before the range opens, which the line starts from. */
  carry: Point | null;
  now: Point | null;
}
export interface BenchRow {
  id: string;
  name: string;
  unit: string;
  nClosed: number;
  nOpen: number;
  closed: { m: number; v: number } | null;
  open: { m: number; v: number } | null;
  /** The best closed score minus the best open one, in points, for percentages only. */
  gap: number | null;
}
export interface Result {
  k: number;
  need: number;
  /** The pick spans three or more areas, so a model also needs scores in two of them. */
  broad: boolean;
  scale: 'eci' | 'typical';
  /** How well the fitted scores line up with ECI among the models that have both, and how many do. */
  r2: number | null;
  nBoth: number;
  points: Point[];
  closed: Line;
  open: Line;
  start: string;
  asOf: string;
  gapNow: number | null;
  gapYearAgo: number | null;
  /** The day closed models first reached the best open model's score, when they lead. */
  caughtUp: string | null;
  benches: BenchRow[];
}

const dayNum = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)) || 1) / 864e5;
const dayStr = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const fullDay = (d: string) => (d.length === 7 ? `${d}-01` : d);

/** A model needs scores on this many of the picked tests, more as the pick grows, so a model scored on a few easy
 * tests can't top a big pick. */
export const needFor = (k: number) => (k <= 2 ? 1 : k < 12 ? 2 : k < 40 ? 3 : 5);

const toLogit = (x: number) => {
  const q = Math.min(0.99, Math.max(0.01, x / 100));
  return Math.log(q / (1 - q));
};

/**
 * The index builder's fit (build-index.ts fitAbility), kept sparse so a pick of a thousand tests stays quick: on the
 * logit scale each score is the model's ability minus the test's difficulty. It alternates between the two until
 * they settle, with difficulties averaging zero. Returns each model's ability and how many tests it has.
 */
export function fitSparse(cols: Map<number, number>[], iters = 300): Map<number, { th: number; has: number }> {
  const em: number[] = [];
  const ej: number[] = [];
  const ez: number[] = [];
  const index = new Map<number, number>();
  const ids: number[] = [];
  cols.forEach((c, j) => {
    for (const [m, v] of c) {
      let i = index.get(m);
      if (i === undefined) {
        i = ids.length;
        index.set(m, i);
        ids.push(m);
      }
      em.push(i);
      ej.push(j);
      ez.push(toLogit(v));
    }
  });
  const k = cols.length;
  const n = ids.length;
  const d = new Float64Array(k);
  const th = new Float64Array(n);
  const has = new Float64Array(n);
  const cnt = new Float64Array(k);
  for (let e = 0; e < ez.length; e++) {
    has[em[e]]++;
    cnt[ej[e]]++;
  }
  for (let it = 0; it < iters; it++) {
    th.fill(0);
    for (let e = 0; e < ez.length; e++) th[em[e]] += ez[e] + d[ej[e]];
    for (let i = 0; i < n; i++) th[i] /= has[i];
    const next = new Float64Array(k);
    for (let e = 0; e < ez.length; e++) next[ej[e]] += th[em[e]] - ez[e];
    let mean = 0;
    for (let j = 0; j < k; j++) mean += next[j] /= cnt[j] || 1;
    mean /= k || 1;
    let move = 0;
    for (let j = 0; j < k; j++) {
      move = Math.max(move, Math.abs(next[j] - mean - d[j]));
      d[j] = next[j] - mean;
    }
    if (move < 1e-6) break;
  }
  const out = new Map<number, { th: number; has: number }>();
  ids.forEach((m, i) => out.set(m, { th: th[i], has: has[i] }));
  return out;
}

export function rangeStart(range: Range, asOf: string, points: Point[]): string {
  if (range === 'all') return points.reduce((lo, p) => (p.day < lo ? p.day : lo), asOf);
  return dayStr(dayNum(asOf) - (range === '1y' ? 365 : 730));
}

function line(points: Point[], start: string, asOf: string): Line {
  const sorted = points.filter((p) => p.day <= asOf).sort((a, b) => a.day.localeCompare(b.day) || b.v - a.v);
  let best: Point | null = null;
  let carry: Point | null = null;
  const steps: Point[] = [];
  for (const p of sorted) {
    if (best && p.v <= best.v) continue;
    best = p;
    if (p.day < start) carry = p;
    else steps.push(p);
  }
  return { steps, carry, now: best };
}
const bestBy = (points: Point[], day: string): Point | null => points.reduce<Point | null>((b, p) => (p.day <= day && (!b || p.v > b.v) ? p : b), null);

export function compute(mx: Matrix, extra: GapExtra, st: State, asOf: string): Result {
  const src: Source = st.src;
  const used = st.b.map((id) => mx.benchIndex.get(id)).filter((bi): bi is number => bi !== undefined && mx.column(bi, src).size > 0);
  const k = used.length;
  const need = needFor(k);
  const empty: Result = { k, need, broad: false, scale: 'typical', r2: null, nBoth: 0, points: [], closed: { steps: [], carry: null, now: null }, open: { steps: [], carry: null, now: null }, start: asOf, asOf, gapNow: null, gapYearAgo: null, caughtUp: null, benches: [] };
  if (!k) return empty;

  const cols = used.map((bi) => mx.normalized(bi, src));
  const fit = fitSparse(cols);
  // a pick across three or more areas also needs a model scored in two of them, so a specialist with a few scores in
  // its own area (an OCR model on document tests) can't top a broad pick
  const areaOf = used.map((bi) => mx.p.benches[bi][2]);
  const broad = new Set(areaOf).size >= 3;
  const areas = new Map<number, Set<string>>();
  if (broad) cols.forEach((c, j) => c.forEach((_, m) => (areas.get(m) ?? areas.set(m, new Set()).get(m)!).add(areaOf[j])));
  const elig = [...fit.entries()].map(([m, x]) => ({ m, ...x })).filter((x) => x.has >= need && (!broad || (areas.get(x.m)?.size ?? 0) >= 2));

  // the ECI scale: a straight line from ability to Epoch AI's index, fit by least squares on the models that have
  // both. R squared says how much of ECI the pick explains: a pick that measures something else shows a low one.
  const both = elig.filter((x) => extra.eci[x.m] > 0);
  let toScale = (th: number) => 100 / (1 + Math.exp(-th));
  let scale: Result['scale'] = 'typical';
  let r2: number | null = null;
  if (both.length >= MIN_ECI) {
    const n = both.length;
    const mt = both.reduce((a, x) => a + x.th, 0) / n;
    const me = both.reduce((a, x) => a + extra.eci[x.m], 0) / n;
    let sxy = 0;
    let sxx = 0;
    let syy = 0;
    for (const x of both) {
      const dx = x.th - mt;
      const dy = extra.eci[x.m] - me;
      sxy += dx * dy;
      sxx += dx * dx;
      syy += dy * dy;
    }
    if (sxx > 0 && syy > 0 && sxy > 0) {
      const slope = sxy / sxx;
      toScale = (th: number) => me + slope * (th - mt);
      scale = 'eci';
      r2 = (sxy * sxy) / (sxx * syy);
    }
  }

  const points: Point[] = [];
  for (const x of elig) {
    const kind = extra.open[x.m];
    const day = mx.p.models[x.m][3];
    if ((kind !== 'o' && kind !== 'c') || !day) continue;
    points.push({ m: x.m, day: fullDay(day), v: toScale(x.th), open: kind === 'o', has: x.has });
  }
  const start = rangeStart(st.range, asOf, points);
  const closedPts = points.filter((p) => !p.open);
  const openPts = points.filter((p) => p.open);
  const closed = line(closedPts, start, asOf);
  const open = line(openPts, start, asOf);
  const gapNow = closed.now && open.now ? closed.now.v - open.now.v : null;
  const yearAgo = dayStr(dayNum(asOf) - 365);
  const c1 = bestBy(closedPts, yearAgo);
  const o1 = bestBy(openPts, yearAgo);
  const gapYearAgo = c1 && o1 ? c1.v - o1.v : null;
  let caughtUp: string | null = null;
  if (gapNow !== null && gapNow > 0 && open.now) {
    const first = closedPts.filter((p) => p.v >= open.now!.v).sort((a, b) => a.day.localeCompare(b.day))[0];
    caughtUp = first?.day ?? null;
  }

  // per test: the best closed and the best open score, and the gap between them
  const benches: BenchRow[] = used.map((bi, j) => {
    const [id, name, , unit] = mx.p.benches[bi];
    const raw = mx.column(bi, src);
    const norm = cols[j];
    let bc: { m: number; v: number } | null = null;
    let bo: { m: number; v: number } | null = null;
    let nc = 0;
    let no = 0;
    for (const [m, n] of norm) {
      const kind = extra.open[m];
      if (kind === 'c') {
        nc++;
        if (!bc || n > norm.get(bc.m)!) bc = { m, v: raw.get(m)! };
      } else if (kind === 'o') {
        no++;
        if (!bo || n > norm.get(bo.m)!) bo = { m, v: raw.get(m)! };
      }
    }
    const gap = unit === '%' && bc && bo ? norm.get(bc.m)! - norm.get(bo.m)! : null;
    return { id, name, unit, nClosed: nc, nOpen: no, closed: bc, open: bo, gap };
  });
  benches.sort((a, b) => (b.gap ?? -Infinity) - (a.gap ?? -Infinity) || a.name.localeCompare(b.name));
  return { k, need, broad, scale, r2, nBoth: both.length, points, closed, open, start, asOf, gapNow, gapYearAgo, caughtUp, benches };
}

// ---- words ------------------------------------------------------------------------------------------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthYear = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const pts = (v: number) => `${f1(Math.abs(v))} ${Math.abs(r1(v)) === 1 ? 'point' : 'points'}`;
const name = (mx: Matrix, m: number) => mx.p.models[m][1];

/** The chart's title: which way the gap went over the past year, in a few words. */
export function verdict(r: Result): string {
  if (r.gapNow === null) return r.k ? 'Not enough open and closed models to compare' : 'Pick a benchmark to start';
  if (r.gapNow <= 0) return 'Open models lead';
  if (r.gapYearAgo === null) return 'Closed models lead';
  const d = r.gapNow - r.gapYearAgo;
  if (Math.abs(d) < 1) return 'The gap is about the same as a year ago';
  return d < 0 ? 'Open models are catching up' : 'Open models are falling behind';
}

export function caption(mx: Matrix, r: Result): string {
  if (!r.k) return 'Add a benchmark, or start from one of the sets above.';
  if (!r.closed.now || !r.open.now) return `To compare, at least one open model and one closed model must have ${r.need === 1 ? `a score on ${r.k === 1 ? 'this benchmark' : `one of these ${r.k} benchmarks`}` : `scores on ${r.need} of these ${r.k} benchmarks`}.`;
  const on = r.k === 1 ? `On ${mx.p.benches[mx.benchIndex.get(r.benches[0].id)!][1]}` : `On these ${r.k.toLocaleString('en-US')} benchmarks`;
  const unit = r.scale === 'eci' ? '' : '%';
  const o = `${name(mx, r.open.now.m)} (${f1(r.open.now.v)}${unit})`;
  const c = `${name(mx, r.closed.now.m)} (${f1(r.closed.now.v)}${unit})`;
  const g = r.gapNow!;
  let s = `${on}, the best open model is ${o}. The best closed model is ${c}. ${g > 0 ? `The open model is ${pts(g)} behind.` : g < 0 ? `The open model is ${pts(g)} ahead.` : 'The two scores are the same.'}`;
  if (r.gapYearAgo !== null) s += r.gapYearAgo < 0 ? ` A year ago, the best open model was ${pts(r.gapYearAgo)} ahead.` : ` A year ago, the best open model was ${pts(r.gapYearAgo)} behind.`;
  if (r.caughtUp) {
    const months = Math.round((dayNum(r.open.now.day) - dayNum(r.caughtUp)) / 30.44);
    if (months >= 1) s += ` A closed model first reached the score of ${name(mx, r.open.now.m)} in ${monthYear(r.caughtUp)}, ${months} ${months === 1 ? 'month' : 'months'} before ${name(mx, r.open.now.m)} was released.`;
  }
  return s;
}

// ---- the chart --------------------------------------------------------------------------------------

export interface Size {
  key: 'wide' | 'narrow';
  w: number;
  h: number;
  font: number;
  gutter: number;
}
export const SIZES: Size[] = [
  { key: 'wide', w: 1120, h: 500, font: 13, gutter: 190 },
  { key: 'narrow', w: 380, h: 320, font: 11, gutter: 0 },
];

function niceStep(span: number, count: number) {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
const addMonths = (d: string, n: number) => {
  const y = Number(d.slice(0, 4));
  const m = Number(d.slice(5, 7)) - 1 + n;
  return `${y + Math.floor(m / 12)}-${String((((m % 12) + 12) % 12) + 1).padStart(2, '0')}-01`;
};
function monthTicks(start: string, end: string, size: Size): string[] {
  const months = (Number(end.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(end.slice(5, 7)) - Number(start.slice(5, 7));
  const per = size.key === 'wide' ? (months <= 13 ? 2 : months <= 30 ? 3 : months <= 60 ? 6 : 12) : months <= 13 ? 3 : months <= 30 ? 6 : 12;
  const out: string[] = [];
  let d = `${start.slice(0, 7)}-01`;
  if (d < start) d = addMonths(d, 1);
  while ((Number(d.slice(5, 7)) - 1) % per !== 0) d = addMonths(d, 1);
  for (; d <= end; d = addMonths(d, per)) out.push(d);
  return out;
}
function spread(ys: number[], gap: number, top: number, bottom: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const out = new Array<number>(ys.length);
  let prev = -Infinity;
  for (const o of order) out[o.i] = prev = Math.max(o.y, prev + gap, top);
  let next = Infinity;
  for (const o of [...order].reverse()) out[o.i] = next = Math.min(out[o.i], next - gap, bottom);
  return out;
}
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** The value of a step line on a day: the last step on or before it, or the carry. */
function at(l: Line, day: string): number | null {
  let v = l.carry?.v ?? null;
  for (const s of l.steps) if (s.day <= day) v = s.v;
  return v;
}

export function chartSvg(mx: Matrix, r: Result, size: Size, label: string): string {
  const { w, h, font, gutter } = size;
  const pad = { l: size.key === 'wide' ? 48 : 36, r: gutter ? gutter + 14 : 12, t: 14, b: 32 };
  const x0 = dayNum(r.start);
  const x1 = dayNum(r.asOf);
  const X = (d: string) => pad.l + ((Math.min(x1, Math.max(x0, dayNum(d))) - x0) / (x1 - x0 || 1)) * (w - pad.l - pad.r);
  const lines = [r.closed, r.open];
  const front = lines.flatMap((l) => [...(l.carry ? [l.carry.v] : []), ...l.steps.map((s) => s.v)]);
  if (!front.length) return `<svg class="og-svg only-${size.key}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"></svg>`;
  // the axis fits the two lines with room below for the crowd of models under them
  let lo = Math.min(...front);
  let hi = Math.max(...front);
  const span = Math.max(hi - lo, r.scale === 'eci' ? 10 : 5);
  lo -= span * 0.25;
  hi += span * 0.04;
  const step = niceStep(hi - lo, size.key === 'wide' ? 8 : 5);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  if (r.scale === 'typical') {
    lo = Math.max(0, lo);
    hi = Math.min(100, hi);
  }
  const Y = (v: number) => h - pad.b - ((v - lo) / (hi - lo || 1)) * (h - pad.t - pad.b);
  const out: string[] = [`<svg class="og-svg only-${size.key}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" style="--f:${font}px">`];
  for (let v = lo; v <= hi + step / 2; v += step) {
    const t = Math.round(v * 1e6) / 1e6;
    out.push(`<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${Y(t)}" y2="${Y(t)}"/><text class="tick" x="${pad.l - 8}" y="${Y(t) + 4}" text-anchor="end">${t}</text>`);
  }
  monthTicks(r.start, r.asOf, size).forEach((d, i) => {
    const t = i === 0 || d.slice(5, 7) === '01' ? `${SHORT[Number(d.slice(5, 7)) - 1]} ${d.slice(2, 4)}` : SHORT[Number(d.slice(5, 7)) - 1];
    out.push(`<text class="tick" x="${X(d)}" y="${h - 10}" text-anchor="middle">${t}</text>`);
  });
  out.push(`<line class="axis" x1="${pad.l}" x2="${w - pad.r}" y1="${h - pad.b}" y2="${h - pad.b}"/>`);

  const unit = r.scale === 'eci' ? '' : '%';
  const tip = (p: Point) => `data-tv="${esc(f1(p.v) + unit)}" data-tn="${esc(name(mx, p.m))}" data-ts="${esc(`${p.open ? 'Open weights' : 'Closed'}. Released ${monthYear(p.day)}. Scored on ${p.has} of the ${r.k} ${r.k === 1 ? 'test' : 'tests'}.`)}"`;
  // every fitted model in the range, faint, under everything else
  for (const p of r.points) {
    if (p.day < r.start || p.v < lo || p.v > hi) continue;
    out.push(`<circle class="og-dot" cx="${X(p.day)}" cy="${Y(p.v)}" r="${size.key === 'wide' ? 3 : 2.2}" fill="${p.open ? OPEN : CLOSED}" ${tip(p)}/>`);
  }
  // the gap: the band between the two lines, from where both exist to today
  const days = [...new Set([r.start, ...lines.flatMap((l) => l.steps.map((s) => s.day)), r.asOf])].sort();
  const band: { x: number; c: number; o: number }[] = [];
  for (const d of days) {
    const c = at(r.closed, d);
    const o = at(r.open, d);
    if (c !== null && o !== null) band.push({ x: X(d), c: Y(c), o: Y(o) });
  }
  if (band.length) {
    let top = `M${band[0].x},${band[0].c}`;
    for (let i = 1; i < band.length; i++) top += `H${band[i].x}V${band[i].c}`;
    let bottom = `V${band.at(-1)!.o}`;
    for (let i = band.length - 2; i >= 0; i--) bottom += `H${band[i + 1].x}V${band[i].o}`;
    out.push(`<path class="og-band" d="${top}${bottom}H${band[0].x}Z"/>`);
  }
  const dots: string[] = [];
  const ends: { l: Line; color: string; who: string; y: number }[] = [];
  lines.forEach((l, i) => {
    const color = i ? OPEN : CLOSED;
    const first = l.carry ?? l.steps[0];
    if (!first) return;
    let d = `M${X(l.carry ? r.start : first.day)},${Y(first.v)}`;
    for (const s of l.steps) d += `H${X(s.day)}V${Y(s.v)}`;
    d += `H${X(r.asOf)}`;
    out.push(`<path class="og-line${i ? ' og-open' : ''}" d="${d}" stroke="${color}"/>`);
    for (const s of l.steps) dots.push(`<g class="og-pt" tabindex="0" ${tip(s)}><circle cx="${X(s.day)}" cy="${Y(s.v)}" r="4.2" fill="${color}" stroke="var(--bg)" stroke-width="2"/><circle class="hit" cx="${X(s.day)}" cy="${Y(s.v)}" r="10"/></g>`);
    if (l.now) ends.push({ l, color, who: i ? 'Open' : 'Closed', y: Y(l.now.v) });
  });
  out.push(...dots);
  if (gutter && ends.length) {
    const ys = spread(
      ends.map((e) => e.y),
      40,
      pad.t + 8,
      h - pad.b - 20,
    );
    const lx = w - pad.r + 12;
    const chars = Math.floor((gutter - 22) / (font * 0.58));
    ends.forEach((e, i) => {
      const y = ys[i];
      out.push(
        `<g class="og-end"><circle cx="${X(r.asOf)}" cy="${e.y}" r="5" fill="var(--bg)" stroke="${e.color}" stroke-width="2.4"/><text class="og-en" x="${lx}" y="${y}" fill="${e.color}">${e.who} ${f1(e.l.now!.v)}${unit}</text><text class="og-el" x="${lx}" y="${y + 17}">${esc(clip(name(mx, e.l.now!.m), chars))}</text></g>`,
      );
    });
  }
  out.push('</svg>');
  return out.join('');
}

/** The key over the chart, which also names the leaders on a phone, where the end labels don't fit. */
export function legend(mx: Matrix, r: Result): string {
  const unit = r.scale === 'eci' ? '' : '%';
  return [r.closed, r.open]
    .map((l, i) => {
      const color = i ? OPEN : CLOSED;
      const sw = `<svg width="24" height="10" aria-hidden="true"><line x1="1" x2="17" y1="5" y2="5" stroke="${color}" stroke-width="2"${i ? ' stroke-dasharray="5 3"' : ''}/><circle cx="18" cy="5" r="3.4" fill="${color}"/></svg>`;
      const lead = l.now ? `: <a href="/models/${esc(mx.p.models[l.now.m][0])}/">${esc(name(mx, l.now.m))}</a> <span class="muted">${f1(l.now.v)}${unit}</span>` : '';
      return `<li>${sw}<span>${i ? 'Best open model' : 'Best closed model'}${lead}</span></li>`;
    })
    .join('');
}

const fmtScore = (v: number, unit: string) => (unit === '%' ? `${f1(v)}%` : Math.abs(v) >= 100 ? String(Math.round(v)) : f1(v));

/** Rows the table shows before its "Show all" button. */
export const TABLE_ROWS = 15;

/** One row per picked test, widest gap first: the best closed and best open model on it, and the gap. */
export function table(mx: Matrix, r: Result, limit = TABLE_ROWS): string {
  if (!r.benches.length) return '';
  const who = (x: { m: number; v: number } | null, unit: string) => (x ? `<span class="og-sv">${esc(fmtScore(x.v, unit))}</span> <a href="/models/${esc(mx.p.models[x.m][0])}/">${esc(name(mx, x.m))}</a>` : '<span class="muted">None scored</span>');
  const rows = r.benches
    .slice(0, limit)
    .map((b) => {
      const gap = b.gap === null ? '' : `${b.gap > 0 ? '+' : b.gap < 0 ? '−' : ''}${f1(Math.abs(b.gap))}`;
      return `<tr><th scope="row"><a href="/benchmarks/${esc(b.id)}/">${esc(b.name)}</a></th><td>${who(b.closed, b.unit)}</td><td>${who(b.open, b.unit)}</td><td class="num">${gap}</td><td class="num">${b.nClosed}</td><td class="num">${b.nOpen}</td></tr>`;
    })
    .join('');
  return `<table class="og-table"><colgroup><col class="og-c-name"/><col class="og-c-who"/><col class="og-c-who"/><col class="og-c-gap"/><col class="og-c-n"/><col class="og-c-n"/></colgroup><thead><tr><th scope="col">Benchmark</th><th scope="col">Best closed</th><th scope="col">Best open</th><th scope="col" class="num">Gap</th><th scope="col" class="num">Closed</th><th scope="col" class="num">Open</th></tr></thead><tbody>${rows}</tbody></table>${r.benches.length > TABLE_ROWS ? `<button type="button" class="og-more og-rows" data-rows>${limit < r.benches.length ? `Show all ${r.benches.length.toLocaleString('en-US')} benchmarks` : 'Show fewer'}</button>` : ''}`;
}

/** The picks as chips with a remove button, the first `show` of them. The rest wait behind a button. */
export function chips(mx: Matrix, st: State, show: number): string {
  return st.b
    .slice(0, show)
    .map((id) => {
      const bi = mx.benchIndex.get(id);
      const nm = bi === undefined ? id : mx.p.benches[bi][1];
      return `<li class="og-chip"><a href="/benchmarks/${esc(id)}/">${esc(nm)}</a><button type="button" class="og-x" data-x="${esc(id)}" aria-label="Remove ${esc(nm)}">×</button></li>`;
    })
    .join('');
}

export function csv(mx: Matrix, r: Result): string {
  const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const head = ['model', 'released', 'weights', r.scale === 'eci' ? 'index_eci_scale' : 'index_typical_test_pct', 'tests_scored', 'closed_record', 'open_record'];
  const rec = new Set([...r.closed.steps, ...r.open.steps, ...(r.closed.carry ? [r.closed.carry] : []), ...(r.open.carry ? [r.open.carry] : [])]);
  const rows = [...r.points]
    .sort((a, b) => a.day.localeCompare(b.day) || b.v - a.v)
    .map((p) => [q(name(mx, p.m)), p.day, p.open ? 'open' : 'closed', f1(p.v), String(p.has), !p.open && rec.has(p) ? '1' : '', p.open && rec.has(p) ? '1' : ''].join(','));
  return [head.join(','), ...rows].join('\n');
}

/** How a preset or the reader's own picks read in the "how" line under the presets. */
export function howLine(st: State, presets: GapPreset[]): string {
  const p = presets.find((x) => x.id === st.preset);
  if (p) return p.how;
  return `Your own set of ${st.b.length} ${st.b.length === 1 ? 'benchmark' : 'benchmarks'}.`;
}

/** The method note under the chart. */
export function methodNote(r: Result): string {
  const scale =
    r.scale === 'eci'
      ? `We then convert the scores to the ECI scale with a straight line. We fit the line on the ${r.nBoth} models that have both scores, so the gap is in ECI points. R² is ${(r.r2 ?? 0).toFixed(2)}. An R² of 1 would mean that the line passes through every model.${(r.r2 ?? 0) < 0.6 ? ' This R² is low, so these tests rank models differently from ECI.' : ''}`
      : 'Too few of these models have an ECI score to convert the scores to the ECI scale. The score shown is the score that the method predicts for a model on a test of average difficulty among the picked tests.';
  const need = `A model needs scores on ${r.need} of the ${r.k.toLocaleString('en-US')} ${r.k === 1 ? 'test' : 'tests'}${r.broad ? ', in at least two areas' : ''}.`;
  return `We combine the picked tests into one score per model. We use the same method as Epoch AI’s Capabilities Index (ECI). The method gives each model an ability and each test a difficulty. It predicts a model’s score on a test from the difference between the two. ${need} ${scale} We leave out models when we have not confirmed whether their weights are public.`;
}

// shared with the page's test, so the URL rules stay in one place
export { Matrix };
export type { Payload };
