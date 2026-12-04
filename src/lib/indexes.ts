// Composite benchmark indexes: benchmarks tagged with facets.combines ('average' | 'fit'), their constituent
// benchmarks, version-to-version recipe diffs, cross-index rank comparisons, and agreement with Epoch AI's
// Capabilities Index (ECI).
import { allSummaries, benchById, eciByModel, modelById, SATURATED, isPercent } from './data.ts';
type BenchmarkSummary = ReturnType<typeof allSummaries>[number];
import { facetsOf } from './facets.ts';
import { familyOf } from './reigns.ts';
import { spearman } from './irt.ts';
import { selfReported } from './self-reported.ts';
import { AA_INDEX_ID } from './aa-index.ts';

export type IndexMethod = 'fit' | 'average';

export interface IndexScoreRow {
  model: string;
  value: number;
  rank: number;
}

export interface IndexRecord {
  id: string;
  summary: BenchmarkSummary;
  method: IndexMethod;
  /** Latest version in its versioned family (or unversioned). */
  latest: boolean;
  /** Earlier versions in the same family that are also composite indexes, newest first. */
  earlier: string[];
  /** Previous version in the same family, if one exists. */
  prevId?: string;
  /** Resolved constituent benchmark summaries. */
  components: BenchmarkSummary[];
  /** Live ranked model scores on this index (uses ECI table for epoch-capabilities-index, else summary.board). */
  scores: IndexScoreRow[];
  /** Unit for displaying scores. */
  unit: string;
  /** Component ids added/dropped compared with prevId (when both name their components). */
  diff?: { prevId: string; prevName: string; added: string[]; dropped: string[] };
}

const summaryMap = new Map(allSummaries().map((s) => [s.b.id, s]));

function scoresForIndex(s: BenchmarkSummary): IndexScoreRow[] {
  if (s.b.id === 'epoch-capabilities-index') {
    return [...eciByModel.entries()]
      .map(([model, e]) => ({ model, value: e.eci }))
      .sort((a, b) => b.value - a.value)
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }
  const rows = s.board.length ? s.board : s.shown.filter((r) => !!r.model);
  const seen = new Set<string>();
  const out: IndexScoreRow[] = [];
  for (const r of rows) {
    if (!r.model || seen.has(r.model)) continue;
    seen.add(r.model);
    out.push({ model: r.model, value: r.value, rank: out.length + 1 });
  }
  return out;
}

let cachedIndexes: IndexRecord[] | undefined;

/** Every composite index in the catalog, newest version first within families, largest live indexes first. */
export function allIndexes(): IndexRecord[] {
  if (cachedIndexes) return cachedIndexes;
  const raw = allSummaries().filter((s) => !!facetsOf(s.b.id)?.combines);
  const idSet = new Set(raw.map((s) => s.b.id));
  const newestOf = (id: string) => familyOf(id).filter((v) => idSet.has(v)).at(-1) ?? id;

  const out: IndexRecord[] = raw.map((s) => {
    const f = facetsOf(s.b.id)!;
    const fam = s.b.family ? familyOf(s.b.id).filter((v) => idSet.has(v)) : [s.b.id];
    const pos = fam.indexOf(s.b.id);
    const prevId = pos > 0 ? fam[pos - 1] : undefined;
    const earlier = pos > 0 ? fam.slice(0, pos).reverse() : [];
    const components = (f.components ?? []).map((cid) => summaryMap.get(cid)).filter((x): x is BenchmarkSummary => !!x);
    const scores = scoresForIndex(s);
    const unit = s.b.id === 'epoch-capabilities-index' ? 'index' : (s.b.unit ?? 'index');

    let diff: IndexRecord['diff'];
    if (prevId) {
      const prevComps = new Set(facetsOf(prevId)?.components ?? []);
      const curComps = new Set(f.components ?? []);
      if (prevComps.size > 0 && curComps.size > 0) {
        const added = [...curComps].filter((c) => !prevComps.has(c) && benchById.has(c));
        const dropped = [...prevComps].filter((c) => !curComps.has(c) && benchById.has(c));
        if (added.length || dropped.length) {
          diff = { prevId, prevName: benchById.get(prevId)?.name ?? prevId, added, dropped };
        }
      }
    }

    return {
      id: s.b.id,
      summary: s,
      method: f.combines!,
      latest: newestOf(s.b.id) === s.b.id,
      earlier,
      prevId,
      components,
      scores,
      unit,
      diff,
    };
  });

  out.sort(
    (a, b) =>
      Number(b.scores.length > 0) - Number(a.scores.length > 0) ||
      b.scores.length - a.scores.length ||
      b.components.length - a.components.length ||
      a.summary.b.name.localeCompare(b.summary.b.name),
  );
  cachedIndexes = out;
  return out;
}

export const indexById = (id: string): IndexRecord | undefined => allIndexes().find((x) => x.id === id);

/** Major live indexes compared side by side in the cross-index matrix. */
export interface MatrixColumn {
  key: string;
  name: string;
  short: string;
  href: string;
  method: IndexMethod;
  unit: string;
  scores: Map<string, IndexScoreRow>;
  isAA?: boolean;
}

export interface MatrixRow {
  model: string;
  cells: (IndexScoreRow | undefined)[];
  covered: number;
  avgRank: number;
  spread: number;
}

export function majorIndexMatrix(limitModels = 16): { cols: MatrixColumn[]; rows: MatrixRow[] } {
  const byId = new Map(allIndexes().map((x) => [x.id, x]));
  const picks: { id: string; short: string; isAA?: boolean }[] = [
    { id: 'epoch-capabilities-index', short: 'Epoch ECI' },
    { id: AA_INDEX_ID, short: 'AA Index v5', isAA: true },
    { id: 'vals-index', short: 'Vals Index' },
    { id: 'cais-text-capabilities-index', short: 'CAIS Text' },
    { id: 'tuesday-work-index', short: 'Tuesday Work' },
    { id: 'conceptual-reasoning-index', short: 'Conceptual' },
  ];

  const cols: MatrixColumn[] = [];
  for (const p of picks) {
    const rec = byId.get(p.id);
    if (!rec || rec.scores.length < 8) continue;
    cols.push({
      key: rec.id,
      name: rec.summary.b.name,
      short: p.short,
      href: `/benchmarks/${rec.id}/`,
      method: rec.method,
      unit: rec.unit,
      scores: new Map(rec.scores.map((r) => [r.model, r])),
      isAA: p.isAA,
    });
  }

  // Include our Self-Reported Index right beside Epoch ECI for instant comparison
  const srScores = [...selfReported.entries()]
    .map(([model, s]) => ({ model, value: s.value, rank: s.rank }))
    .sort((a, b) => a.rank - b.rank);
  if (srScores.length >= 10) {
    cols.splice(1, 0, {
      key: 'self-reported',
      name: 'Self-Reported Index',
      short: 'Self-Reported',
      href: '/methodology/#self-reported',
      method: 'fit',
      unit: 'index',
      scores: new Map(srScores.map((r) => [r.model, r])),
    });
  }

  // Candidate models: models ranked in at least 2 of these major indexes, prioritizing recent top-ranked models
  const allModels = new Set<string>();
  for (const col of cols) for (const r of [...col.scores.values()].slice(0, 35)) allModels.add(r.model);

  const rows: MatrixRow[] = [];
  for (const model of allModels) {
    const cells = cols.map((c) => c.scores.get(model));
    const present = cells.filter((x): x is IndexScoreRow => !!x);
    if (present.length < 3) continue;
    const ranks = present.map((x) => x.rank);
    const avgRank = ranks.reduce((a, b) => a + b, 0) / ranks.length;
    const spread = Math.max(...ranks) - Math.min(...ranks);
    rows.push({ model, cells, covered: present.length, avgRank, spread });
  }
  rows.sort((a, b) => a.avgRank - b.avgRank || b.covered - a.covered);
  return { cols, rows: rows.slice(0, limitModels) };
}

/** Underlying benchmarks that appear across the most latest-version indexes. */
export interface SharedComponent {
  summary: BenchmarkSummary;
  indexes: { id: string; name: string }[];
  saturated: boolean;
}

export function sharedComponents(minIndexes = 2): SharedComponent[] {
  const byComp = new Map<string, { id: string; name: string }[]>();
  for (const idx of allIndexes().filter((x) => x.latest)) {
    for (const c of idx.components) {
      const list = byComp.get(c.b.id) ?? [];
      list.push({ id: idx.id, name: idx.summary.b.name });
      byComp.set(c.b.id, list);
    }
  }
  return [...byComp.entries()]
    .filter(([, list]) => list.length >= minIndexes)
    .map(([cid, list]) => {
      const s = summaryMap.get(cid)!;
      const bestVal = s.best?.value;
      const saturated = isPercent(s.b.unit) && s.b.better !== 'lower' && bestVal !== undefined && bestVal >= SATURATED;
      return { summary: s, indexes: list.sort((a, b) => a.name.localeCompare(b.name)), saturated };
    })
    .sort((a, b) => b.indexes.length - a.indexes.length || a.summary.b.name.localeCompare(b.summary.b.name));
}

/** Correlation & biggest rank movers of one composite index against Epoch AI's Capabilities Index. */
export interface EciAgreement {
  overlap: number;
  rho: number;
  higherHere: { model: string; hereRank: number; eciRank: number; delta: number }[];
  lowerHere: { model: string; hereRank: number; eciRank: number; delta: number }[];
}

export function eciAgreement(rec: IndexRecord): EciAgreement | null {
  if (rec.id === 'epoch-capabilities-index' || rec.scores.length < 6) return null;
  const both = rec.scores.filter((r) => eciByModel.has(r.model));
  if (both.length < 6) return null;
  // Rank within the overlapping set so rank deltas are apples-to-apples
  const hereOrder = [...both].sort((a, b) => a.rank - b.rank);
  const eciOrder = [...both].sort((a, b) => eciByModel.get(b.model)!.eci - eciByModel.get(a.model)!.eci);
  const hereRank = new Map(hereOrder.map((r, i) => [r.model, i + 1]));
  const eciRank = new Map(eciOrder.map((r, i) => [r.model, i + 1]));

  const rho = spearman(
    both.map((r) => r.value),
    both.map((r) => eciByModel.get(r.model)!.eci),
  );
  const deltas = both.map((r) => {
    const hr = hereRank.get(r.model)!;
    const er = eciRank.get(r.model)!;
    return { model: r.model, hereRank: hr, eciRank: er, delta: er - hr }; // positive = ranked higher here than on ECI
  });
  const higherHere = deltas.filter((d) => d.delta >= 2).sort((a, b) => b.delta - a.delta).slice(0, 3);
  const lowerHere = deltas.filter((d) => d.delta <= -2).sort((a, b) => a.delta - b.delta).slice(0, 3);
  return { overlap: both.length, rho, higherHere, lowerHere };
}

/** Display helper for model names without importing data.ts in Astro templates. */
export const modelLabel = (id: string) => modelById.get(id)?.name ?? id;
