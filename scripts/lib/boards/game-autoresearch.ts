import { jsLiteral } from '../html.ts';

interface Recipe { model: string; cell: string; broken: boolean; multiplier1h: number | null; curve: { hours: number; elo: number }[] }
interface Budget { starter: { hours: number; elo: number; n: number }[]; recipes: Recipe[]; fill?: Recipe[] }

// One `const NAME = <literal>;` from a TypeScript source file, read as data (never run). The type annotation before
// the `=` may hold braces of its own, so the literal starts at the first bracket or digit after it.
export function literal(source: string, name: string): unknown {
  const at = source.search(new RegExp(`const ${name}\\b[^=]*=\\s*[\\[{0-9.-]`));
  if (at < 0) throw new Error(`Game Autoresearch Bench: ${name} missing from the source`);
  const from = source.slice(at).search(/=\s*[[{0-9.-]/) + at;
  const rest = source.slice(from + 1).trimStart(), i = source.length - rest.length;
  if (rest[0] === '[' || rest[0] === '{') return jsLiteral(source, i);
  return Number(rest.match(/^-?[\d.]+/)![0]);
}

export const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
// Both editions use the same budget-adjusted starter comparison, before standardization.
export function recipeScores(topSrc: string, costSrc: string, budget: string) {
  const OFFSETS = literal(topSrc, 'CELL_OFFSETS') as Record<'1h' | '8h', Record<string, number>>;
  const CRASH = literal(topSrc, 'CRASH_MULT') as number;
  const FIT = literal(costSrc, 'FIT') as { einf: number; b: number; alpha: number };
  if (!OFFSETS['1h'] || !OFFSETS['8h'] || !(CRASH > 0) || !(FIT.alpha > 0))
    throw new Error('Game Autoresearch Bench: invalid calibration');
  // The starter's compute curve: weighted pool-adjacent-violators over its measured points, read log-linearly, and
  // past its longest run extended with the shape of the fitted power law.
  const B = JSON.parse(budget) as Budget;
  if (!B.starter.every((p, i) => Number.isFinite(p.hours) && p.hours > 0 && (!i || B.starter[i - 1].hours < p.hours) &&
    Number.isFinite(p.elo) && Number.isInteger(p.n) && p.n > 0))
    throw new Error('Game Autoresearch Bench: invalid starter curve');
  const blocks: { lt: number; elo: number; w: number }[] = [];
  for (const p of B.starter) {
    blocks.push({ lt: Math.log2(p.hours), elo: p.elo, w: p.n });
    while (blocks.length > 1 && blocks[blocks.length - 2].elo >= blocks[blocks.length - 1].elo) {
      const b = blocks.pop()!, a = blocks.pop()!, w = a.w + b.w;
      blocks.push({ lt: (a.lt * a.w + b.lt * b.w) / w, elo: (a.elo * a.w + b.elo * b.w) / w, w });
    }
  }
  const K = blocks.map((b) => ({ hours: 2 ** b.lt, elo: b.elo })), TOP = K[K.length - 1];
  const fitHours = (elo: number) => (FIT.b / Math.max(FIT.einf - elo, 1e-9)) ** (1 / FIT.alpha);
  const starterHours = (elo: number) => {
    if (elo >= TOP.elo) return TOP.hours * (fitHours(elo) / fitHours(TOP.elo));
    if (elo <= K[0].elo) { const s = (K[1].elo - K[0].elo) / Math.log2(K[1].hours / K[0].hours); return K[0].hours * 2 ** ((elo - K[0].elo) / s); }
    for (let i = 1; i < K.length; i++) if (elo <= K[i].elo) return K[i - 1].hours * (K[i].hours / K[i - 1].hours) ** ((elo - K[i - 1].elo) / (K[i].elo - K[i - 1].elo));
    return TOP.hours;
  };
  const obs: Record<'1h' | '8h', { model: string; cell: string; y: number }[]> = { '1h': [], '8h': [] };
  for (const r of [...B.recipes, ...(B.fill ?? [])]) {
    if (r.cell === 'zero-shot') continue;
    const model = r.model === 'Opus 5.5' ? 'Claude Opus 5.5' : r.model;
    const end = r.curve[r.curve.length - 1];
    // A missing measurement for a completed recipe must never turn into a crash penalty.
    if (!Object.hasOwn(OFFSETS['1h'], r.cell) || !Object.hasOwn(OFFSETS['8h'], r.cell) ||
      (r.broken === true ? end !== undefined || r.multiplier1h !== null :
        r.broken !== false || !end || end.hours !== 8 || !Number.isFinite(end.elo) ||
        typeof r.multiplier1h !== 'number' || !(r.multiplier1h > 0)))
      throw new Error('Game Autoresearch Bench: invalid recipe measurement for ' + model);
    obs['1h'].push({ model, cell: r.cell, y: Math.log(r.broken || r.multiplier1h === null ? CRASH : r.multiplier1h) });
    obs['8h'].push({ model, cell: r.cell, y: Math.log(r.broken || !end ? CRASH : starterHours(end.elo) / end.hours) });
  }
  const effect = (k: '1h' | '8h', model: string) => {
    const mine = obs[k].filter((o) => o.model === model && OFFSETS[k][o.cell] !== undefined);
    return mine.length ? mean(mine.map((o) => o.y - OFFSETS[k][o.cell])) : undefined;
  };
  const scores: Record<string, number> = {};
  for (const m of new Set(obs['8h'].map((o) => o.model))) {
    const e1 = effect('1h', m), e8 = effect('8h', m);
    if (e1 !== undefined && e8 !== undefined) scores[m] = Math.exp((e1 + e8) / 2);
  }
  return { scores, starterHours };
}
