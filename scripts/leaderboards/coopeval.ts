import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const COL_MAP: Record<string, { model: string; setting?: string }> = {
  claude: { model: 'Claude Sonnet 4.5', setting: 'low' },
  'gemini-r': { model: 'Gemini 3 Flash', setting: 'medium' },
  'gemini-b': { model: 'Gemini 3 Flash', setting: 'no-reasoning' },
  'gpt-5.2': { model: 'GPT-5.2', setting: 'low' },
  'gpt-4o': { model: 'GPT-4o (snapshot unspecified)' },
  'qwen-30b': { model: 'Qwen3-30B-A3B-Instruct-2507' },
};

const board: Leaderboard = {
  benchmark: 'coopeval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.15267',
  feed: 'https://arxiv.org/html/2604.15267',
  terms: 'Table 2 from the CoopEval paper (arXiv:2604.15267, CC BY 4.0).',
  headline: 'Mean normalized cooperative payoff (scaled to %, where 0 is all-defect and 100 is all-cooperate) averaged across six institutional mechanism settings over four social dilemmas.',
  parts: {
    noMechanism: 'No Mechanism',
    repetition: 'Repetition',
    reputationNeg: 'Reputation-',
    reputationPos: 'Reputation+',
    mediation: 'Mediation',
    contracting: 'Contracting',
  },
  stats: {
    meanFitness: { name: 'Mean replicator fitness', unit: '%', better: 'higher' },
    meanDr: { name: 'Mean deviation rank', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.15267');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Results aggregated from all four social dilemmas/i.test(x.caption));
    if (!t) throw new Error('CoopEval Table 2 not found');

    const header = t.rows[0] ?? [];
    const cols: { idx: number; key: string; model: string; setting?: string }[] = [];
    for (let ci = 0; ci < header.length; ci++) {
      const k = (header[ci] ?? '').trim().toLowerCase();
      const mapped = COL_MAP[k];
      if (mapped) cols.push({ idx: ci, key: k, ...mapped });
    }

    const mechKeys: Record<string, string> = {
      nomechanism: 'noMechanism',
      repetition: 'repetition',
      'reputation-': 'reputationNeg',
      'reputation+': 'reputationPos',
      mediation: 'mediation',
      contracting: 'contracting',
    };

    const rows: LeaderboardRow[] = [];
    for (const c of cols) {
      const means: Record<string, number> = {};
      const fits: number[] = [];
      const drs: number[] = [];
      for (const r of t.rows.slice(1)) {
        const mech = (r[0] ?? '').trim().toLowerCase();
        const metric = (r[1] ?? '').trim().toLowerCase();
        const v = firstNum(r[c.idx]);
        if (v === undefined) continue;
        const mk = mechKeys[mech];
        if (metric === 'mean' && mk) means[mk] = round(v * 100, 1);
        else if (metric === 'fitness') fits.push(v * 100);
        else if (metric === 'dr') drs.push(v);
      }
      const meanVals = Object.values(means);
      if (meanVals.length < 6) continue;
      const overall = meanVals.reduce((a, b) => a + b, 0) / meanVals.length;
      const meanFitness = fits.length ? round(fits.reduce((a, b) => a + b, 0) / fits.length, 1) : undefined;
      const meanDr = drs.length ? round(drs.reduce((a, b) => a + b, 0) / drs.length, 2) : undefined;
      rows.push({
        model: c.model,
        ...(c.setting ? { setting: c.setting } : {}),
        score: round(overall, 1),
        metrics: {
          ...means,
          ...(meanFitness !== undefined ? { meanFitness } : {}),
          ...(meanDr !== undefined ? { meanDr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
