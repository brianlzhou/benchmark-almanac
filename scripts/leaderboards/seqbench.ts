import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.13042';

const MODEL_MAP: Record<string, string> = {
  'Veo 2.0': 'Veo 2',
  'Pika 2.2': 'Pika v2.2',
};

export default {
  benchmark: 'seqbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SeqBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables I and II.`,
  headline: 'Dynamic Temporal Graphs (DTG) Narrative Coherence average score (0 to 1) from Table II, with per-difficulty-order and content-category narrative coherence scores in parts and Table I Visual Details average score in stats.',
  parts: {
    ssmaSs: { name: 'SSMA_SS', group: 'Difficulty & Order' },
    ssmaFo: { name: 'SSMA_FO', group: 'Difficulty & Order' },
    ssmaSi: { name: 'SSMA_SI', group: 'Difficulty & Order' },
    msmaSs: { name: 'MSMA_SS', group: 'Difficulty & Order' },
    msmaFo: { name: 'MSMA_FO', group: 'Difficulty & Order' },
    msmaSi: { name: 'MSMA_SI', group: 'Difficulty & Order' },
    sssa: { name: 'SSSA', group: 'Difficulty & Order' },
    mssa: { name: 'MSSA', group: 'Difficulty & Order' },
    animal: { name: 'Animal', group: 'Content' },
    human: { name: 'Human', group: 'Content' },
    imaginary: { name: 'Imaginary', group: 'Content' },
    object: { name: 'Object', group: 'Content' },
  },
  stats: {
    visualDetails: { name: 'Visual Details Avg Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /TABLE I\b/i.test(x.caption) && /Visual Details/i.test(x.caption));
    const t2 = tables.find((x) => /TABLE II\b/i.test(x.caption) && /Narrative Coherence/i.test(x.caption));
    if (!t1 || !t2) throw new Error('seqbench: Table I or Table II not found');

    const visMap = new Map<string, number>();
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const avg = firstNum(r[13]);
      if (raw && avg !== undefined) visMap.set(raw, round(avg, 3));
    }

    const keys = [
      'ssmaSs', 'ssmaFo', 'ssmaSi', 'msmaSs', 'msmaFo', 'msmaSi', 'sssa', 'mssa',
      'animal', 'human', 'imaginary', 'object',
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[13]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 3);
      }
      const vis = visMap.get(raw);
      if (vis !== undefined) metrics.visualDetails = vis;

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 3),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`seqbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
