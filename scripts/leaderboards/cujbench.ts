import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'qwen3-vl-235b': 'Qwen3-VL-235B-A22B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'cujbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.23455',
  feed: 'https://arxiv.org/html/2604.23455',
  terms: 'Table IV from the CUJBench paper (arXiv:2604.23455, CC BY-NC-SA 4.0).',
  headline: 'Root-cause diagnosis accuracy (A@1, scaled to %) across 87 browser-to-backend failure scenarios under Full, Browser, and Retrieval baselines.',
  stats: {
    pooledA1: { name: 'Pooled A@1 across all baselines', unit: '%', better: 'higher', note: 'Table IV reports one value and 95% interval per model across all three baselines, spanning 261 runs (257 for GLM-4.6V).' },
    submissionRate: { name: 'Submission rate', unit: '%', better: 'higher' },
    componentMatch: { name: 'Component match', unit: '%', better: 'higher' },
    layerMatch: { name: 'Layer match', unit: '%', better: 'higher' },
    typeMatch: { name: 'Fault type match', unit: '%', better: 'higher' },
    pce: { name: 'Process coverage (equal)', unit: '%', better: 'higher' },
    pcw: { name: 'Process coverage (weighted)', unit: '%', better: 'higher' },
    toolCoverage: { name: 'Tool coverage', unit: '%', better: 'higher' },
    evidenceRecall: { name: 'Evidence recall', unit: '%', better: 'higher' },
    calls: { name: 'Tool calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.23455');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /TABLE\s+IV\b/i.test(x.caption) && /Main evaluation results/i.test(x.caption));
    if (!t) throw new Error('CUJBench Table IV not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawModel = r[0]?.trim() ?? '';
      const baseline = r[1]?.trim() ?? '';
      if (!rawModel || !baseline || isRefRow(rawModel)) continue;
      const a1 = firstNum(r[3]);
      if (a1 === undefined) continue;
      const sr = firstNum(r[4]);
      const cm = firstNum(r[5]);
      const lm = firstNum(r[6]);
      const tm = firstNum(r[7]);
      const pce = firstNum(r[8]);
      const pcw = firstNum(r[9]);
      const tc = firstNum(r[10]);
      const er = firstNum(r[11]);
      const calls = firstNum(r[12]);

      // This cell spans Browser, Full and Retrieval. Its interval belongs only to pooled A@1.
      const pooled = r[2]?.match(/^(\.\d+) \[(\.\d+), (\.\d+)\]$/);
      if (!pooled || !(Number(pooled[2]) <= Number(pooled[1]) && Number(pooled[1]) <= Number(pooled[3]))) {
        throw new Error('CUJBench Table IV pooled interval changed');
      }
      const mapped = MODEL_MAP[rawModel.toLowerCase()] ?? rawModel;
      rows.push({
        model: guardSnapshot(mapped),
        setting: baseline.toLowerCase(),
        score: round(a1 * 100, 1),
        metrics: {
          pooledA1: round(Number(pooled[1]) * 100, 1),
          pooledA1Low: round(Number(pooled[2]) * 100, 1),
          pooledA1High: round(Number(pooled[3]) * 100, 1),
          ...(sr !== undefined ? { submissionRate: round(sr * 100, 1) } : {}),
          ...(cm !== undefined ? { componentMatch: round(cm * 100, 1) } : {}),
          ...(lm !== undefined ? { layerMatch: round(lm * 100, 1) } : {}),
          ...(tm !== undefined ? { typeMatch: round(tm * 100, 1) } : {}),
          ...(pce !== undefined ? { pce: round(pce * 100, 1) } : {}),
          ...(pcw !== undefined ? { pcw: round(pcw * 100, 1) } : {}),
          ...(tc !== undefined ? { toolCoverage: round(tc * 100, 1) } : {}),
          ...(er !== undefined ? { evidenceRecall: round(er * 100, 1) } : {}),
          ...(calls !== undefined ? { calls } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
