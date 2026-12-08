// The perplexity page's data: the published loss and Mercor's runs from data/perplexity.json, plus each model's best
// reported score on the four public tests. Those come from labs' launch posts and model cards, leaderboards and
// Epoch AI's runs, the same pool the index builder uses, so labs that publish no loss and that Mercor didn't run
// still get an estimate. Epoch AI's collected claims and agents built around a model stay out.
import raw from '../../data/perplexity.json';
import { models, labs, cardScores, leaderboardScores, epochScores, viaBoardScores, bestPerModel, benchById, AS_OF } from './data.ts';
import { labColor } from './palette.ts';
import { PUBLIC_TESTS, type PplData, type Run } from './ppl-view.ts';

let cached: PplData | null = null;

export function pplData(): PplData {
  if (cached) return cached;
  const data = structuredClone(raw) as PplData;
  const tests = data.proxy.tests.slice(0, PUBLIC_TESTS).map((t) => t.benchmark);
  const pool = [...cardScores, ...leaderboardScores, ...epochScores, ...viaBoardScores].filter((s) => s.model && !s.system && s.unit === '%');
  const best = tests.map((id) => {
    const b = benchById.get(id);
    if (!b) throw new Error(`perplexity: no benchmark ${id}`);
    return new Map(bestPerModel(pool.filter((s) => s.benchmark === id), b).map((s) => [s.model, Math.round(s.value * 10) / 10]));
  });
  const byId = new Map(models.map((m) => [m.id, m]));
  const ids = [...new Set(best.flatMap((m) => [...m.keys()]))].filter((id) => byId.get(id)?.lab).sort();
  const runs: Run[] = ids.map((id) => {
    const m = byId.get(id)!;
    return { model: id, name: m.name, lab: m.lab!, released: m.released ?? undefined, scores: [...best.map((x) => x.get(id) ?? null), null, null] };
  });
  data.reported = { asOf: AS_OF, runs };
  const used = new Set([...runs.map((r) => r.lab), ...data.proxy.runs.map((r) => r.lab)]);
  data.labs = Object.fromEntries(labs.filter((l) => used.has(l.id)).map((l) => [l.id, { name: l.name, color: labColor(l.id) }]));
  cached = data;
  return data;
}
