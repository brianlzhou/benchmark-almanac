import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.15832';

function pct(raw: string | undefined): number | undefined {
  const v = firstNum(raw);
  return v === undefined ? undefined : round(v * 100, 1);
}

const board: Leaderboard = {
  benchmark: 'picq',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2602.15832)',
  headline: 'Fidelity F1 (%) for identifying missing relevant personas on PICQ-drama (Table 2, scaled from 0 to 1)',
  parts: {
    precision: { name: 'Fidelity Precision', group: 'Fidelity', unit: '%', better: 'higher' },
    recall: { name: 'Fidelity Recall', group: 'Fidelity', unit: '%', better: 'higher' },
  },
  stats: {
    influence: { name: 'Influence Score', unit: 'score', better: 'higher' },
    inaccessibility: { name: 'Inaccessibility Score', unit: 'score', better: 'lower' },
    avgPersonas: { name: 'Average Identified Personas', unit: 'count', better: 'higher' },
  },
  aliases: {
    'Llama3.1-8B': 'llama-3-1-8b',
    'Llama3.1-70B': 'llama-3-1-70b-instruct',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-32B': 'qwen3-32b',
    'GPT-4.1': 'gpt-4-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2:/i.test(t.caption) && /missing relevant personas/i.test(t.caption));
    if (!tbl) throw new Error('PICQ Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Models$/i.test(raw) || isRefRow(raw)) continue;
      const f1 = pct(r[5]);
      if (f1 === undefined) continue;

      const isMulti = /-Multi$/i.test(raw);
      const model = raw.replace(/-Multi$/i, '').trim();
      const setting = isMulti ? 'Multi-task Prompting' : 'Baseline Prompting';

      const metrics: Record<string, number> = {};
      const prec = pct(r[3]);
      const rec = pct(r[4]);
      const infl = firstNum(r[1]);
      const inacc = firstNum(r[2]);
      const avgPer = firstNum(r[6]);
      if (prec !== undefined) metrics.precision = prec;
      if (rec !== undefined) metrics.recall = rec;
      if (infl !== undefined) metrics.influence = infl;
      if (inacc !== undefined) metrics.inaccessibility = inacc;
      if (avgPer !== undefined) metrics.avgPersonas = avgPer;

      rows.push({
        model,
        setting,
        score: f1,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
