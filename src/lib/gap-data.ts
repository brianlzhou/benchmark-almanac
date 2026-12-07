// The open and closed page's extra data, beside the index builder's matrix (/build/matrix.json): whether each model's
// weights are open, its ECI score for the scale, and the preset sets of benchmarks. /open-gap/extra.json serves it,
// and the page renders its default view from it on the server. The math lives in gap-view.ts.
import { buildPayload } from './build-data.ts';
import { models, benchById, benchSummary, eciByModel, AS_OF } from './data.ts';
import { areaOf } from './taxonomy.ts';
import { isCapabilityEval } from './eval-kind.ts';
import { isComposite } from './facets.ts';
import { Matrix, type GapExtra, type GapPreset } from './gap-view.ts';

/** A benchmark joins a preset when at least this many open and this many closed models have a score on it. */
export const MIN_EACH = 3;
/**
 * A benchmark also needs this many models that Epoch AI's index ranks. That keeps the pool to tests of the general
 * models ECI covers: an image or OCR board's models have no ECI score, and a few easy niche boards would otherwise
 * crown a narrow model.
 */
export const MIN_RANKED = 5;
/** The two story presets take this many benchmarks. */
const STORY = 12;

let cached: GapExtra | null = null;

export function gapExtra(): GapExtra {
  if (cached) return cached;
  const p = buildPayload();
  const weights = new Map(models.map((m) => [m.id, m.weights]));
  const open = p.models.map(([id]) => (weights.get(id) === 'open' ? 'o' : weights.get(id) === 'closed' ? 'c' : '-')).join('');
  const eci = p.models.map(([id]) => Math.round((eciByModel.get(id)?.eci ?? 0) * 10) / 10);
  const mx = new Matrix(p);

  // the pool: capability tests (not risk or behavior, not composite indexes, whose parts would count twice) that at
  // least three open and three closed models have scores on, five of them ranked by ECI
  const pool: { id: string; bi: number }[] = [];
  p.benches.forEach(([id], bi) => {
    const b = benchById.get(id);
    if (!b || !isCapabilityEval(b) || isComposite(id)) return;
    let o = 0;
    let c = 0;
    let ranked = 0;
    for (const m of mx.column(bi, 'all').keys()) {
      if (open[m] === 'o') o++;
      else if (open[m] === 'c') c++;
      if (eci[m] > 0) ranked++;
    }
    if (o >= MIN_EACH && c >= MIN_EACH && ranked >= MIN_RANKED) pool.push({ id, bi });
  });
  const ids = (keep: (id: string) => boolean) => pool.filter((x) => keep(x.id)).map((x) => x.id);
  const bench = (id: string) => benchById.get(id)!;
  const each = `that at least ${MIN_EACH} open and ${MIN_EACH} closed models took, ${MIN_RANKED} of them ranked by Epoch AI’s index`;
  const presets: GapPreset[] = [];
  const add = (id: string, name: string, how: (n: number) => string, b: string[]) => {
    if (b.length >= 2) presets.push({ id, name, how: how(b.length), b });
  };
  add('all', 'Every benchmark', (n) => `All ${n.toLocaleString('en-US')} benchmarks ${each}.`, ids(() => true));
  add('math', 'Math', (n) => `The ${n} math benchmarks ${each}.`, ids((id) => bench(id).category === 'math'));
  add('code', 'Coding', (n) => `The ${n} coding benchmarks ${each}.`, ids((id) => areaOf(bench(id).category) === 'code'));
  add('agents', 'Agents', (n) => `The ${n} agent benchmarks ${each}.`, ids((id) => areaOf(bench(id).category) === 'agents'));
  add('knowledge', 'Knowledge', (n) => `The ${n} knowledge and language benchmarks ${each}.`, ids((id) => areaOf(bench(id).category) === 'knowledge'));
  add('puzzles', 'Puzzles', (n) => `The ${n} puzzle, logic and chess benchmarks ${each}.`, ids((id) => ['science-puzzles', 'games-puzzles'].includes(bench(id).subcategory ?? '')));
  add('vals', 'Vals AI boards', (n) => `The ${n} boards Vals AI runs ${each}.`, ids((id) => /\bVals\b/.test(bench(id).org ?? '')));

  // the two stories: the tests where the past year's best closed model leads its best open one by the most, and by
  // the least. Only tests a lab cited in a launch post in the past year, so the stories use tests
  // people know. Percentages where higher is better, two or more models of each kind from the past year, and one
  // version per benchmark family.
  const since = new Date(Date.parse(AS_OF) - 365 * 864e5).toISOString().slice(0, 10);
  const recent = new Set(p.models.map((m, i) => ((m[3] ?? '') >= since ? i : -1)).filter((i) => i >= 0));
  const gaps = new Map<string, { id: string; gap: number; n: number }>();
  for (const { id, bi } of pool) {
    const [, , , unit, better] = p.benches[bi];
    if (unit !== '%' || better < 0) continue;
    if (!benchSummary(id).cites.some((c) => (c.card.date ?? '') >= since)) continue;
    let bo = -Infinity;
    let bc = -Infinity;
    let no = 0;
    let nc = 0;
    for (const [m, v] of mx.column(bi, 'all')) {
      if (!recent.has(m)) continue;
      if (open[m] === 'o') {
        no++;
        bo = Math.max(bo, v);
      } else if (open[m] === 'c') {
        nc++;
        bc = Math.max(bc, v);
      }
    }
    if (no < 2 || nc < 2) continue;
    const fam = bench(id).family ?? id;
    const prev = gaps.get(fam);
    if (!prev || no + nc > prev.n) gaps.set(fam, { id, gap: bc - bo, n: no + nc });
  }
  const ranked = [...gaps.values()].sort((a, b) => b.gap - a.gap || a.id.localeCompare(b.id));
  add('widest', 'Widest gaps', (n) => `The ${n} benchmarks labs cited in launch posts this past year where the year’s best closed model leads the best open one by the most.`, ranked.slice(0, STORY).map((x) => x.id));
  add('narrowest', 'Narrowest gaps', (n) => `The ${n} benchmarks labs cited in launch posts this past year where the year’s best open model comes closest to the best closed one, or passes it.`, ranked.slice(-STORY).reverse().map((x) => x.id));

  cached = { v: 1, open, eci, presets };
  return cached;
}
