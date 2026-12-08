// The perplexity page: OpenAI and Anthropic publish their models' pretraining loss, and Mercor's six multiple-choice
// tests track it. We fit the published loss against the tests' average on each lab's scale, then read an estimate
// off the fit for every model Mercor ran, including those whose labs publish nothing. A second source, the scores
// labs and leaderboards reported on the four public tests, reaches every lab at the cost of a looser fit.
// data/perplexity.json holds the published numbers and Mercor's runs, and src/lib/ppl-data.ts adds the reported
// scores. This file holds the math and the markup, so the server render and the page script draw the same thing.
// Every name is escaped.

/** A lab id from data/labs.json. */
export type Lab = string;
export type Fit = 'log' | 'line';
export type Source = 'mercor' | 'reported';

export interface DPoint {
  label: string;
  /** The month the lab plots the model at, YYYY-MM. */
  month: string;
  loss: number;
  /** released: on the lab's main line. other: released but off it. internal: not released. */
  kind: 'released' | 'other' | 'internal';
  /** Our model records this point covers. A base model can stand for two products. */
  models?: string[];
  milestone?: string;
}
export interface Disclosure {
  lab: 'openai' | 'anthropic';
  title: string;
  url: string;
  published: string;
  measure: string;
  note: string;
  points: DPoint[];
}
export interface Test {
  name: string;
  benchmark: string;
  note?: string;
}
export interface Run {
  model: string;
  name: string;
  lab: Lab;
  /** YYYY-MM-DD, for the reported scores, which keep each lab's models of the past year. */
  released?: string;
  /** One score per test, in the order of `tests`, or null where the model has none. */
  scores: (number | null)[];
}
export interface PplData {
  disclosed: Disclosure[];
  proxy: { maker: string; title: string; url: string; archived: string; published: string; setting: string; note: string; tests: Test[]; runs: Run[] };
  /** Each model's best reported score on the four public tests, from labs' posts and cards and from leaderboards. */
  reported?: { asOf: string; runs: Run[] };
  /** Lab names and colors for the reported scores, beyond the three Mercor ran. */
  labs?: Record<string, { name: string; color: string }>;
}
export interface State {
  src: Source;
  /** Which of the six tests count, as a flag per test. The reported scores use only the first four. */
  on: boolean[];
  fit: Fit;
  scale: 'openai' | 'anthropic';
  /** Every model with reported scores, rather than each lab's lowest. */
  all: boolean;
}

export const LAB_NAME: Record<string, string> = { openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google DeepMind' };
export const LAB_COLOR: Record<string, string> = { openai: 'var(--lab-openai)', anthropic: 'var(--lab-anthropic)', google: 'var(--lab-google)' };
export const SOURCE_LABEL: Record<Source, string> = { mercor: 'Mercor’s runs', reported: 'Reported scores' };
/** The tests anyone can run. Mercor's two multiple-choice versions are not public, so nobody reports them. */
export const PUBLIC_TESTS = 4;
/** Each source's starting picks: all six of Mercor's, or GPQA Diamond alone, the public test most labs report. */
export const DEFAULT_ON: Record<Source, boolean[]> = { mercor: [true, true, true, true, true, true], reported: [false, true, false, false, false, false] };
export const startState = (): State => ({ src: 'mercor', on: [...DEFAULT_ON.mercor], fit: 'log', scale: 'openai', all: false });
const sameOn = (a: boolean[], b: boolean[]) => a.length === b.length && a.every((x, i) => x === b[i]);
export const FIT_LABEL: Record<Fit, string> = { log: 'Log of the error rate', line: 'Straight line' };
export const SCALES = ['openai', 'anthropic'] as const;
export const SCALE_LABEL: Record<State['scale'], string> = { openai: 'OpenAI’s scale', anthropic: 'Anthropic’s scale' };

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MINUS = '−';
const signed = (v: number, d: number) => `${v < 0 ? MINUS : ''}${Math.abs(v).toFixed(d)}`;
/** Losses keep three decimals, the precision both labs publish. */
export const f3 = (v: number) => v.toFixed(3);
const f1 = (v: number) => v.toFixed(1);

// ---- the URL ----------------------------------------------------------------------------------------
// ?off=4,5 drops Mercor's tests by position. ?src=reported&on=0,1 picks the reported tests by position, since that
// source starts with one test rather than all of them. &fit=line, &scale=anthropic, &all=1

const testsOf = (src: Source) => (src === 'reported' ? PUBLIC_TESTS : 6);

export function readState(search: string, fallback: State): State {
  const q = new URLSearchParams(search);
  const st: State = { ...fallback, on: [...fallback.on] };
  if (q.get('src') === 'reported') {
    st.src = 'reported';
    st.on = [...DEFAULT_ON.reported];
  }
  const off = q.get('off');
  const pick = q.get('on');
  if (st.src === 'reported' && pick) {
    const keep = new Set(pick.split(',').map(Number));
    const on = st.on.map((_, i) => i < testsOf(st.src) && keep.has(i));
    if (on.some(Boolean)) st.on = on;
  } else if (st.src === 'mercor' && off) {
    const drop = new Set(off.split(',').map(Number));
    const on = st.on.map((_, i) => !drop.has(i));
    if (on.some(Boolean)) st.on = on;
  }
  if (q.get('fit') === 'line' || q.get('fit') === 'log') st.fit = q.get('fit') as Fit;
  if (q.get('scale') === 'openai' || q.get('scale') === 'anthropic') st.scale = q.get('scale') as State['scale'];
  if (q.get('all') === '1') st.all = true;
  return st;
}
export function writeState(st: State, fallback: State): string {
  const q = new URLSearchParams();
  if (st.src !== fallback.src) q.set('src', st.src);
  if (!sameOn(st.on, st.src === fallback.src ? fallback.on : DEFAULT_ON[st.src])) {
    if (st.src === 'reported') q.set('on', st.on.flatMap((x, i) => (x && i < testsOf(st.src) ? [i] : [])).join(','));
    else q.set('off', st.on.flatMap((x, i) => (x ? [] : [i])).join(','));
  }
  if (st.fit !== fallback.fit) q.set('fit', st.fit);
  if (st.scale !== fallback.scale) q.set('scale', st.scale);
  if (st.all && st.src === 'reported') q.set('all', '1');
  const s = q.toString().replace(/%2C/g, ',');
  return s ? `?${s}` : '';
}
/** Switching the source starts that source's own picks. */
export const withSource = (st: State, src: Source): State => (src === st.src ? st : { ...st, src, on: [...DEFAULT_ON[src]] });

// ---- the math ---------------------------------------------------------------------------------------

/** The average of the picked tests, or null when a run lacks one of them. */
export function proxyOf(scores: (number | null)[], on: boolean[]): number | null {
  let s = 0;
  let n = 0;
  for (let i = 0; i < on.length; i++) {
    if (!on[i]) continue;
    const v = scores[i];
    if (v === null || v === undefined || !Number.isFinite(v)) return null;
    s += v;
    n++;
  }
  return n ? s / n : null;
}

/** Accuracy gains get harder near 100%, so the log fit works on the error rate. */
export const xform = (fit: Fit, acc: number) => (fit === 'log' ? Math.log(Math.max(0.5, 100 - acc)) : acc);

export function lineFit(xs: number[], ys: number[]): { a: number; b: number } {
  const n = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const b = sxx ? sxy / sxx : 0;
  return { a: my - b * mx, b };
}

function ranks(v: number[]): number[] {
  const order = v.map((x, i) => ({ x, i })).sort((p, q) => p.x - q.x);
  const r = new Array<number>(v.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1].x === order[i].x) j++;
    for (let k = i; k <= j; k++) r[order[k].i] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}
function pearson(x: number[], y: number[]): number {
  const n = x.length;
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}
/** Spearman's rank correlation, with tied values sharing their average rank. */
export const spearman = (x: number[], y: number[]) => pearson(ranks(x), ranks(y));

/** One published point that Mercor also ran, with the average proxy of the runs it covers. */
export interface Ref {
  p: DPoint;
  x: number;
  runs: Run[];
}
export interface Scale {
  d: Disclosure;
  refs: Ref[];
  a: number;
  b: number;
  r2: number;
  rho: number;
  /** Leave-one-out: refit without each point and predict it. The root mean square of those misses. */
  loo: number;
  /** The proxy range the fit has seen, so estimates outside it are flagged as reaching past it. */
  lo: number;
  hi: number;
  at: (acc: number) => number;
}

/** The runs a source gives: Mercor's, or every model with reported scores. */
export const runsFor = (data: PplData, st: State): Run[] => (st.src === 'reported' ? (data.reported?.runs ?? []) : data.proxy.runs);

export function scaleFor(data: PplData, d: Disclosure, st: State): Scale | null {
  const byModel = new Map(runsFor(data, st).map((r) => [r.model, r]));
  const refs: Ref[] = [];
  for (const p of d.points) {
    if (p.kind === 'internal') continue;
    const runs = (p.models ?? []).map((m) => byModel.get(m)).filter((r): r is Run => !!r);
    const xs = runs.map((r) => proxyOf(r.scores, st.on)).filter((v): v is number => v !== null);
    if (xs.length) refs.push({ p, runs, x: xs.reduce((s, v) => s + v, 0) / xs.length });
  }
  if (refs.length < 3) return null;
  const tx = refs.map((r) => xform(st.fit, r.x));
  const ys = refs.map((r) => r.p.loss);
  const { a, b } = lineFit(tx, ys);
  const my = ys.reduce((s, y) => s + y, 0) / ys.length;
  const sst = ys.reduce((s, y) => s + (y - my) ** 2, 0);
  const sse = ys.reduce((s, y, i) => s + (y - a - b * tx[i]) ** 2, 0);
  let sq = 0;
  for (let i = 0; i < refs.length; i++) {
    const f = lineFit(
      tx.filter((_, j) => j !== i),
      ys.filter((_, j) => j !== i),
    );
    sq += (f.a + f.b * tx[i] - ys[i]) ** 2;
  }
  const xs = refs.map((r) => r.x);
  return {
    d,
    refs,
    a,
    b,
    r2: sst ? 1 - sse / sst : 0,
    rho: spearman(xs, ys),
    loo: Math.sqrt(sq / refs.length),
    lo: Math.min(...xs),
    hi: Math.max(...xs),
    at: (acc: number) => a + b * xform(st.fit, acc),
  };
}

export interface Row {
  run: Run;
  proxy: number;
  /** The loss the scale's own lab published for this model, if it did. */
  published: number | null;
  estimate: number;
  /** The proxy falls outside the range the fit was made on. */
  beyond: boolean;
}
export interface Result {
  src: Source;
  k: number;
  scales: Record<'openai' | 'anthropic', Scale | null>;
  scale: Scale | null;
  rows: Row[];
  /** One row per lab, its lowest value: the reported scores' default view. */
  perLab: boolean;
  /** How many models have the picked reported scores, for the "Show every model" button. */
  total: number;
  name: (lab: Lab) => string;
  color: (lab: Lab) => string;
}

const shownOf = (x: Row) => x.published ?? x.estimate;
const byShown = (p: Row, q: Row) => shownOf(p) - shownOf(q) || q.proxy - p.proxy;
const yearBefore = (d: string) => `${Number(d.slice(0, 4)) - 1}${d.slice(4)}`;

export function compute(data: PplData, st: State): Result {
  const k = st.on.filter(Boolean).length;
  const scales = { openai: null, anthropic: null } as Result['scales'];
  for (const d of data.disclosed) scales[d.lab] = k ? scaleFor(data, d, st) : null;
  const sc = scales[st.scale];
  let rows: Row[] = [];
  if (sc) {
    const pub = new Map<string, number>();
    for (const p of sc.d.points) for (const m of p.models ?? []) pub.set(m, p.loss);
    for (const run of runsFor(data, st)) {
      const x = proxyOf(run.scores, st.on);
      if (x === null) continue;
      const own = run.lab === sc.d.lab ? (pub.get(run.model) ?? null) : null;
      rows.push({ run, proxy: x, published: own, estimate: sc.at(x), beyond: x < sc.lo - 0.05 || x > sc.hi + 0.05 });
    }
    rows.sort(byShown);
  }
  const total = rows.length;
  const perLab = st.src === 'reported' && !st.all;
  if (perLab) {
    // each lab's lowest: its lowest published value when it has one, else its lowest estimate, among labs with a
    // model released in the year before the data's date
    const cut = yearBefore(data.reported?.asOf ?? '9999-12-31');
    const best = new Map<string, Row>();
    for (const x of rows) {
      const cur = best.get(x.run.lab);
      if (!cur || (x.published !== null && (cur.published === null || x.published < cur.published)) || (cur.published === null && x.published === null && shownOf(x) < shownOf(cur))) best.set(x.run.lab, x);
    }
    const recent = new Set(rows.filter((x) => (x.run.released ?? '') >= cut).map((x) => x.run.lab));
    rows = [...best.values()].filter((x) => recent.has(x.run.lab)).sort(byShown);
  }
  const name = (lab: Lab) => data.labs?.[lab]?.name ?? LAB_NAME[lab] ?? lab;
  const color = (lab: Lab) => data.labs?.[lab]?.color ?? LAB_COLOR[lab] ?? 'var(--lab-other)';
  return { src: st.src, k, scales, scale: sc, rows, perLab, total, name, color };
}

/** An estimate for scores the reader types in: blanks drop out, and each scale is refit on the tests given. */
export function estimateFor(data: PplData, st: State, scores: (number | null)[]) {
  const on = st.on.map((x, i) => x && scores[i] !== null && Number.isFinite(scores[i]!));
  const k = on.filter(Boolean).length;
  if (!k) return null;
  const x = proxyOf(scores, on)!;
  const own: State = { ...st, on };
  return {
    k,
    proxy: x,
    scales: data.disclosed.map((d) => {
      const sc = scaleFor(data, d, own);
      return sc ? { lab: d.lab, value: sc.at(x), loo: sc.loo, beyond: x < sc.lo || x > sc.hi, near: nearest(sc, sc.at(x)) } : null;
    }),
  };
}

/** The published model whose loss is closest to a value, for "near GPT-6 Astra" in the words. */
function nearest(sc: Scale, v: number): DPoint | null {
  let best: DPoint | null = null;
  for (const p of sc.d.points) if (p.kind !== 'internal' && (!best || Math.abs(p.loss - v) < Math.abs(best.loss - v))) best = p;
  return best;
}

// ---- words ------------------------------------------------------------------------------------------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
export const humanDay = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${ordinal(Number(d.slice(8, 10)))}, ${d.slice(0, 4)}`;
const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const count = (n: number, one: string, many: string) => `${n < WORDS.length ? WORDS[n] : n} ${n === 1 ? one : many}`;

/** Under "What did the labs publish?" */
export function publishedCaption(data: PplData): string {
  const [o, a] = data.disclosed;
  // each lab's newest released model, and the newest one at least a year older
  const year = (d: Disclosure) => {
    const r = d.points.filter((p) => p.kind === 'released').sort((p, q) => p.month.localeCompare(q.month));
    const last = r.at(-1)!;
    const cut = `${Number(last.month.slice(0, 4)) - 1}${last.month.slice(4)}`;
    const before = [...r].reverse().find((p) => p.month <= cut) ?? r[0];
    const months = (Number(last.month.slice(0, 4)) - Number(before.month.slice(0, 4))) * 12 + Number(last.month.slice(5, 7)) - Number(before.month.slice(5, 7));
    return { text: `from ${f3(before.loss)} for ${before.label} to ${f3(last.loss)} for ${last.label}`, months };
  };
  const yo = year(o);
  const ya = year(a);
  return `OpenAI published ${o.points.length} values on ${humanDay(o.published)}. Anthropic published ${a.points.length} values on ${humanDay(a.published)}. OpenAI’s loss fell ${yo.text} in ${yo.months} months. Anthropic’s loss fell ${ya.text} in ${ya.months} months. Each lab measures the loss on its own code, so the numbers of one lab cannot be compared with the numbers of the other.`;
}

/** Under "Does the proxy track it?" */
export function trackCaption(data: PplData, r: Result, s: State): string {
  const o = r.scales.openai;
  const a = r.scales.anthropic;
  if (!r.k) return 'Pick at least one test.';
  if (!o || !a) return 'Too few models with a published loss have scores on these tests to fit a line.';
  if (r.src === 'reported') {
    const picked = data.proxy.tests.filter((_, i) => s.on[i]).map((t) => t.name);
    const on = picked.length === 1 ? `the reported ${picked[0]} score` : `the average of the reported scores on ${count(picked.length, 'test', 'tests')}`;
    return `${corr(on, o, a)} Labs usually report scores at their highest reasoning effort. ${data.proxy.maker} ran every model at its lowest effort. For this reason, reported scores usually match the published loss less closely than ${data.proxy.maker}’s scores do.`;
  }
  const one = data.proxy.tests.find((_, i) => s.on[i])?.name;
  const on = r.k === 1 ? `the ${one} score` : `the average score on the ${count(r.k, 'picked test', 'picked tests')}`;
  const ad = data.disclosed.find((d) => d.lab === 'anthropic')!;
  const gap = days(data.proxy.published, ad.published);
  return `${corr(on, o, a)} Anthropic published its numbers ${gap} days after ${data.proxy.maker} published its runs, so ${data.proxy.maker} could not use them to choose the tests.`;
}
/** The two labs' rank correlations, and what the number means. */
const corr = (on: string, o: Scale, a: Scale) =>
  `For OpenAI’s ${o.refs.length} models, the rank correlation between ${on} and the published loss is ${signed(o.rho, 2)}. For Anthropic’s ${a.refs.length} models, it is ${signed(a.rho, 2)}. A value of ${MINUS}1 would mean that a higher score always goes with a lower loss.`;

/** Under "Where do the other models land?" */
export function estimateCaption(r: Result): string {
  const sc = r.scale;
  if (!sc || !r.rows.length) return 'Pick at least one test.';
  // models whose labs publish no loss at all
  const est = r.rows.filter((x) => x.published === null && x.run.lab !== 'openai' && x.run.lab !== 'anthropic');
  const top = est[0];
  if (!top) return '';
  const near = nearest(sc, top.estimate);
  const nearTxt = near ? ` The closest published value is ${f3(near.loss)}, for ${near.label}.` : '';
  const who = r.src === 'reported' ? `${top.run.name} from ${r.name(top.run.lab)}` : top.run.name;
  let s = `On ${SCALE_LABEL[sc.d.lab]}, the lowest estimate for a model from a lab that publishes no loss is ${f3(top.estimate)}, for ${who}.${nearTxt}`;
  if (r.perLab) {
    const next = est.filter((x) => x.run.lab !== top.run.lab).slice(0, 3);
    if (next.length) s += ` The next lowest are ${list(next.map((x) => `${f3(x.estimate)} for ${r.name(x.run.lab)}’s ${x.run.name}`))}.`;
  }
  return `${s} The typical miss is ${f3(sc.loo)}. This is how far the estimates are from the published values, for models that have both.`;
}
const list = (xs: string[]) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
/** The method note under the estimates. */
export function methodNote(data: PplData, r: Result, s: State): string {
  const sc = r.scale;
  const fit = s.fit === 'log' ? 'the log of the error rate, where the error rate is 100 minus the average score' : 'the average score';
  const r2 = sc ? ` R² is ${sc.r2.toFixed(2)} over ${sc.refs.length} models. An R² of 1 would mean that the line passes through every point.` : '';
  const from =
    s.src === 'reported'
      ? `For each model, we take its best reported score on each picked test. The scores come from labs’ launch posts, model cards and leaderboards. We average the scores. For each lab, we then fit a straight line between the published loss and ${fit}. Where one published value covers two models, we use the average of the two models.${r2}${r.perLab ? ' The chart shows the lowest value for each lab that released a model in the past year.' : ''}`
      : `We average the picked tests for every model ${data.proxy.maker} ran. For each lab, we then fit a straight line between the published loss and ${fit}.${r2}`;
  return `${from} An estimate is the loss that the line gives for a model’s score. It is not a measurement of the model. Post-training can raise a model’s test scores without changing its base model, and then the estimate is too low.`;
}

// ---- charts -----------------------------------------------------------------------------------------

export interface Size {
  key: 'wide' | 'narrow';
  w: number;
  h: number;
  font: number;
}
export const PANEL: Size[] = [
  { key: 'wide', w: 560, h: 340, font: 12 },
  { key: 'narrow', w: 380, h: 280, font: 11 },
];

function niceStep(span: number, n: number) {
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
function ticks(lo: number, hi: number, n: number) {
  const step = niceStep(hi - lo, n);
  const a = Math.floor(lo / step) * step;
  const b = Math.ceil(hi / step) * step;
  const out: number[] = [];
  for (let v = a; v <= b + step / 2; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return { lo: a, hi: b, out, step };
}
/** Enough decimals to write every tick exactly: a step of 0.025 needs three. */
const decimals = (step: number) => {
  for (let d = 0; d < 6; d++) if (Math.abs(step * 10 ** d - Math.round(step * 10 ** d)) < 1e-6) return d;
  return 6;
};
const monthX = (m: string) => Number(m.slice(0, 4)) + (Number(m.slice(5, 7)) - 0.5) / 12;
function spread(ys: number[], gap: number, top: number, bottom: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const out = new Array<number>(ys.length);
  let prev = -Infinity;
  for (const o of order) out[o.i] = prev = Math.max(o.y, prev + gap, top);
  let next = Infinity;
  for (const o of [...order].reverse()) out[o.i] = next = Math.min(out[o.i], next - gap, bottom);
  return out;
}
const KIND_LINE: Record<DPoint['kind'], string> = { released: 'Released', other: 'Released, plotted apart from the main line', internal: 'Not released' };

/** One lab's published loss by month. Released models carry the line, internal ones are rings. */
export function timelineSvg(d: Disclosure, size: Size): string {
  const { w, h, font } = size;
  const pad = { l: size.key === 'wide' ? 52 : 44, r: size.key === 'wide' ? 132 : 16, t: 16, b: 30 };
  const color = LAB_COLOR[d.lab];
  const xs = d.points.map((p) => monthX(p.month));
  const x0 = Math.floor(Math.min(...xs));
  const x1 = Math.ceil(Math.max(...xs) + 0.01);
  const yt = ticks(Math.min(...d.points.map((p) => p.loss)), Math.max(...d.points.map((p) => p.loss)), size.key === 'wide' ? 6 : 4);
  const X = (v: number) => pad.l + ((v - x0) / (x1 - x0)) * (w - pad.l - pad.r);
  const Y = (v: number) => h - pad.b - ((v - yt.lo) / (yt.hi - yt.lo)) * (h - pad.t - pad.b);
  const dec = decimals(yt.step);
  const out: string[] = [`<svg class="pp-svg only-${size.key}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${LAB_NAME[d.lab]}’s published loss by month`)}" style="--f:${font}px">`];
  for (const v of yt.out) out.push(`<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tick" x="${pad.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(dec)}</text>`);
  const every = x1 - x0 > 4 && size.key === 'narrow' ? 2 : 1;
  for (let y = x0; y <= x1; y += every) out.push(`<text class="tick" x="${X(y)}" y="${h - 9}" text-anchor="middle">${y}</text>`);
  out.push(`<line class="axis" x1="${pad.l}" x2="${w - pad.r}" y1="${h - pad.b}" y2="${h - pad.b}"/>`);
  const main = d.points.filter((p) => p.kind === 'released').sort((p, q) => p.month.localeCompare(q.month));
  if (main.length > 1) out.push(`<path class="pp-line" d="${main.map((p, i) => `${i ? 'L' : 'M'}${X(monthX(p.month)).toFixed(1)},${Y(p.loss).toFixed(1)}`).join('')}" stroke="${color}"/>`);
  for (const p of d.points) {
    const cx = X(monthX(p.month));
    const cy = Y(p.loss);
    const tip = `data-tv="${esc(f3(p.loss))}" data-tn="${esc(p.label)}" data-ts="${esc(`${KIND_LINE[p.kind]}. Plotted at ${monthName(p.month)}.${p.milestone ? ` ${LAB_NAME[d.lab]}’s caption: ${p.milestone}.` : ''}`)}"`;
    const mark =
      p.kind === 'internal'
        ? `<circle cx="${cx}" cy="${cy}" r="4.6" fill="var(--bg)" stroke="${color}" stroke-width="2"/>`
        : p.kind === 'other'
          ? `<circle cx="${cx}" cy="${cy}" r="3.6" fill="${color}" opacity="0.45"/>`
          : `<circle cx="${cx}" cy="${cy}" r="4.2" fill="${color}" stroke="var(--bg)" stroke-width="1.6"/>`;
    out.push(`<g class="pp-pt" tabindex="0" ${tip}>${mark}<circle class="hit" cx="${cx}" cy="${cy}" r="10"/></g>`);
  }
  // name the newest released model and the lowest internal one, in the right margin
  if (size.key === 'wide') {
    const ends = [main.at(-1), d.points.filter((p) => p.kind === 'internal').sort((p, q) => p.loss - q.loss)[0]].filter((p): p is DPoint => !!p);
    const ly = spread(
      ends.map((p) => Y(p.loss)),
      34,
      pad.t + 6,
      h - pad.b - 18,
    );
    const lx = w - pad.r + 14;
    ends.forEach((p, i) => {
      const cx = X(monthX(p.month));
      out.push(`<path class="pp-lead" d="M${cx + 7},${Y(p.loss)}L${lx - 4},${ly[i] - 4}"/><text class="pp-lab" x="${lx}" y="${ly[i] - 4}">${esc(p.label.replace(/^Internal model, /, 'Internal, '))}</text><text class="pp-lv" x="${lx}" y="${ly[i] + 12}">${f3(p.loss)}</text>`);
    });
  }
  out.push('</svg>');
  return out.join('');
}

/** One lab's published loss against the proxy, with the fitted curve. */
export function scatterSvg(sc: Scale, size: Size): string {
  const { w, h, font } = size;
  const wide = size.key === 'wide';
  const pad = { l: wide ? 52 : 44, r: wide ? 120 : 14, t: 16, b: 34 };
  const color = LAB_COLOR[sc.d.lab];
  const xt = ticks(Math.min(...sc.refs.map((r) => r.x)) - 2, Math.max(...sc.refs.map((r) => r.x)) + 2, wide ? 6 : 4);
  const ys = sc.refs.map((r) => r.p.loss);
  const yt = ticks(Math.min(...ys), Math.max(...ys), wide ? 6 : 4);
  const X = (v: number) => pad.l + ((v - xt.lo) / (xt.hi - xt.lo)) * (w - pad.l - pad.r);
  const Y = (v: number) => h - pad.b - ((v - yt.lo) / (yt.hi - yt.lo)) * (h - pad.t - pad.b);
  const dec = decimals(yt.step);
  const out: string[] = [`<svg class="pp-svg only-${size.key}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${LAB_NAME[sc.d.lab]}’s published loss against the test average`)}" style="--f:${font}px">`];
  for (const v of yt.out) out.push(`<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tick" x="${pad.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(dec)}</text>`);
  for (const v of xt.out) out.push(`<text class="tick" x="${X(v)}" y="${h - 12}" text-anchor="middle">${v}%</text>`);
  out.push(`<line class="axis" x1="${pad.l}" x2="${w - pad.r}" y1="${h - pad.b}" y2="${h - pad.b}"/>`);
  // the fitted curve, clipped to the plot
  const seg: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const x = xt.lo + ((xt.hi - xt.lo) * i) / 60;
    const y = sc.at(x);
    if (y < yt.lo || y > yt.hi) continue;
    seg.push(`${seg.length ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`);
  }
  if (seg.length > 1) out.push(`<path class="pp-fit" d="${seg.join('')}"/>`);
  const pts = sc.refs.map((r) => ({ r, cx: X(r.x), cy: Y(r.p.loss) }));
  for (const { r, cx, cy } of pts) {
    const tip = `data-tv="${esc(`${f3(r.p.loss)} loss, ${f1(r.x)}% average`)}" data-tn="${esc(r.p.label)}" data-ts="${esc(`${r.runs.length > 1 ? `The average of ${r.runs.map((x) => x.name).join(' and ')}. ` : ''}The line gives ${f3(sc.at(r.x))}.`)}"`;
    out.push(`<g class="pp-pt" tabindex="0" ${tip}><circle cx="${cx}" cy="${cy}" r="4.4" fill="${color}" stroke="var(--bg)" stroke-width="1.6"/><circle class="hit" cx="${cx}" cy="${cy}" r="10"/></g>`);
  }
  if (wide) {
    // labels in the right margin, pushed apart, with a leader to each point
    const ly = spread(
      pts.map((p) => p.cy),
      font + 3,
      pad.t,
      h - pad.b,
    );
    const lx = w - pad.r + 10;
    pts.forEach((p, i) => {
      out.push(`<path class="pp-lead" d="M${p.cx + 6},${p.cy}L${lx - 4},${ly[i]}"/><text class="pp-lab" x="${lx}" y="${ly[i] + 4}">${esc(short(p.r.p.label))}</text>`);
    });
  }
  out.push('</svg>');
  return out.join('');
}
// "Claude 2" keeps its name, since a bare "2" reads as a number
const short = (s: string) => s.replace(/^Claude (?=\D)/, '');

/** The estimates as a dot plot, lowest loss first. Filled dots are published values, rings are estimates. */
export function estimateSvg(r: Result, size: Size): string {
  const sc = r.scale;
  if (!sc || !r.rows.length) return `<svg class="pp-svg pp-est only-${size.key}" viewBox="0 0 ${size.w} 40" role="img" aria-label="No estimates"></svg>`;
  const wide = size.key === 'wide';
  const w = wide ? 1120 : 380;
  const row = wide ? 24 : 22;
  // reported scores reach many labs, so their rows name the lab and the colors need no key
  const name = wide ? (r.src === 'reported' ? 330 : 220) : 128;
  const val = wide ? 120 : 52;
  const pad = { l: name + 12, r: val + 12, t: 8, b: 30 };
  const h = pad.t + r.rows.length * row + pad.b;
  const vals = r.rows.flatMap((x) => [x.published ?? x.estimate, x.estimate - sc.loo, x.estimate + sc.loo]);
  const xt = ticks(Math.min(...vals), Math.max(...vals), wide ? 8 : 4);
  const X = (v: number) => pad.l + ((v - xt.lo) / (xt.hi - xt.lo)) * (w - pad.l - pad.r);
  const dec = decimals(xt.step);
  const font = wide ? 13 : 11;
  const out: string[] = [`<svg class="pp-svg pp-est only-${size.key}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Published and estimated loss on ${SCALE_LABEL[sc.d.lab]}`)}" style="--f:${font}px">`];
  for (const v of xt.out) out.push(`<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="${pad.t}" y2="${h - pad.b}"/><text class="tick" x="${X(v)}" y="${h - 10}" text-anchor="middle">${v.toFixed(dec)}</text>`);
  r.rows.forEach((x, i) => {
    const cy = pad.t + i * row + row / 2;
    const color = r.color(x.run.lab);
    const shown = x.published ?? x.estimate;
    const score = r.src === 'reported' ? `a reported score of ${f1(x.proxy)}%` : `an average score of ${f1(x.proxy)}%`;
    const what = x.published !== null ? `Published by ${r.name(x.run.lab)}. The line gives ${f3(x.estimate)}.` : `${r.name(x.run.lab)}. Estimated from ${score}.${x.beyond ? ' This score is outside the range of scores used for the line.' : ''} Typical miss ${f3(sc.loo)}.`;
    const tip = `data-tv="${esc(f3(shown))}" data-tn="${esc(x.run.name)}" data-ts="${esc(what)}"`;
    const short = x.run.name.replace(/^Claude /, '').replace(/^Gemini /, 'Gem. ');
    const label = wide && r.src === 'reported' ? `<tspan class="pp-nl">${esc(r.name(x.run.lab))}</tspan><tspan dx="8">${esc(x.run.name)}</tspan>` : esc(wide ? x.run.name : short);
    out.push(`<g class="pp-row" tabindex="0" ${tip}><rect class="hit" x="0" y="${cy - row / 2}" width="${w}" height="${row}"/>`);
    out.push(`<a href="/models/${esc(x.run.model)}/"><text class="pp-name" x="${name}" y="${cy + 4}" text-anchor="end">${label}</text></a>`);
    if (x.published === null) {
      out.push(`<line class="pp-band" x1="${X(x.estimate - sc.loo)}" x2="${X(x.estimate + sc.loo)}" y1="${cy}" y2="${cy}" stroke="${color}"/>`);
      out.push(`<circle cx="${X(x.estimate)}" cy="${cy}" r="4.6" fill="var(--bg)" stroke="${color}" stroke-width="2"${x.beyond ? ' stroke-dasharray="2 2"' : ''}/>`);
    } else out.push(`<circle cx="${X(x.published)}" cy="${cy}" r="4.8" fill="${color}" stroke="var(--bg)" stroke-width="1.6"/>`);
    out.push(`<text class="pp-val" x="${w - val}" y="${cy + 4}">${f3(shown)}${wide ? `<tspan class="pp-kind" dx="8">${x.published !== null ? 'published' : 'estimate'}</tspan>` : ''}</text></g>`);
  });
  out.push(`<line class="axis" x1="${pad.l}" x2="${w - pad.r}" y1="${h - pad.b}" y2="${h - pad.b}"/>`);
  out.push('</svg>');
  return out.join('');
}

/** The key over the estimates. */
export function estimateKey(r: Result): string {
  const present = new Set(r.rows.map((x) => x.run.lab));
  // Mercor ran three labs, named here. The reported scores reach many, and each row names its own.
  const labs = r.src === 'reported' ? [] : (['openai', 'anthropic', 'google'] as Lab[]).filter((l) => present.has(l));
  const sw = (c: string, filled: boolean) => `<svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="${filled ? c : 'var(--bg)'}" stroke="${filled ? 'var(--bg)' : c}" stroke-width="${filled ? 1.4 : 2}"/></svg>`;
  return [
    ...labs.map((l) => `<li>${sw(r.color(l), true)}<span>${esc(r.name(l))}</span></li>`),
    `<li>${sw('var(--ink-2)', true)}<span>Published</span></li>`,
    `<li>${sw('var(--ink-2)', false)}<span>Estimate, with its typical miss</span></li>`,
    ...(r.rows.some((x) => x.beyond && x.published === null) ? [`<li><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="var(--bg)" stroke="var(--ink-2)" stroke-width="2" stroke-dasharray="2 2"/></svg><span>Outside the range of scores used for the line</span></li>`] : []),
  ].join('');
}

/** The proxy and the fit for each lab, as a line of numbers under its scatter. */
export function fitLine(sc: Scale | null): string {
  if (!sc) return 'Too few models to fit a line.';
  return `Rank correlation ${signed(sc.rho, 2)}, R² ${sc.r2.toFixed(2)}, typical miss ${f3(sc.loo)}`;
}

export function csv(data: PplData, r: Result, s: State): string {
  const q = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
  const tests = data.proxy.tests.filter((_, i) => s.on[i]).map((t) => t.name);
  // Mercor's runs carry no release dates, so only the reported scores get that column
  const rep = s.src === 'reported';
  const head = ['model', 'lab', ...(rep ? ['released'] : []), `${rep ? 'reported' : 'mercor'}_average_${tests.map((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '_')).join('_and_')}_pct`, `published_loss_${s.scale}`, `estimated_loss_${s.scale}`, 'typical_miss', 'outside_fit_range'];
  const rows = r.rows.map((x) => [q(x.run.name), q(r.name(x.run.lab)), ...(rep ? [x.run.released ?? ''] : []), f1(x.proxy), x.published === null ? '' : f3(x.published), f3(x.estimate), r.scale ? f3(r.scale.loo) : '', x.beyond ? '1' : ''].join(','));
  return [head.join(','), ...rows].join('\n');
}

