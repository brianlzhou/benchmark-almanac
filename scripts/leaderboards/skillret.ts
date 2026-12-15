import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parseParamsBillions(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)\s*([MB])$/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  return m[2].toUpperCase() === 'B' ? v : Math.round((v / 1000) * 10000) / 10000;
}

const board: Leaderboard = {
  benchmark: 'skillret',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.05726',
  feed: 'https://arxiv.org/html/2605.05726',
  terms: 'Tables 3, 19 and 21 from the SkillRet paper (arXiv:2605.05726, CC BY 4.0).',
  headline: 'First-stage retrieval NDCG@10 across 4,392 queries over 6,006 agent skills on the corrected SkillRet evaluation set.',
  stats: {
    queriesPerSecond: { name: 'Queries per second', unit: 'count', better: 'higher', note: 'Throughput at the batch size in Table 21. BM25 uses the CPU.' },
    throughputBatch: { name: 'Throughput batch size', unit: 'count', note: 'Batch size for throughput only. Embedding latency uses a single query.' },
    latencyMs: { name: 'Query latency', unit: 'ms', better: 'lower', note: 'Batch size 1 for embedding models. BM25 uses the CPU.' },
    ndcg5: { name: 'NDCG@5', unit: '%', better: 'higher' },
    ndcg15: { name: 'NDCG@15', unit: '%', better: 'higher' },
    recall5: { name: 'Recall@5', unit: '%', better: 'higher' },
    recall10: { name: 'Recall@10', unit: '%', better: 'higher' },
    recall15: { name: 'Recall@15', unit: '%', better: 'higher' },
    completeness5: { name: 'Completeness@5', unit: '%', better: 'higher' },
    completeness10: { name: 'Completeness@10', unit: '%', better: 'higher' },
    completeness15: { name: 'Completeness@15', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.05726');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /First-stage retrieval results/i.test(t.caption));
    if (!tbl) throw new Error('SkillRet Table 3 not found');
    const split = tables.find((t) => /^Table 19\b/i.test(t.caption) && /Per-Sub-category/i.test(t.caption));
    const timing = tables.find((t) => /^Table 21\b/i.test(t.caption) && /Embedding latency/i.test(t.caption));
    const order = ['0.6B', '0.6B-ft', '8B', '8B-ft'];
    if (!split || split.rows[1]?.slice(3).join('|') !== [...order, ...order].join('|') ||
        split.rows[0]?.[3] !== 'NDCG@10' || split.rows[0]?.[7] !== 'Recall@10') {
      throw new Error('SkillRet Table 19 columns changed');
    }
    if (timing?.rows[0]?.[3] !== 'Latency (ms)') throw new Error('SkillRet Table 21 latency column changed');
    const latency = new Map<string, Record<string, number>>();
    if (timing.rows[0][2] !== 'Batch' || timing.rows[0][4] !== 'Queries/s') throw new Error('SkillRet throughput columns changed');
    for (const [label, , batch, ms, rate] of timing.rows.slice(1)) {
      const name = label === 'BM25 (CPU)' ? 'BM25' : label;
      if (!/^\d+(?:\.\d+)?$/.test(ms) || latency.has(name)) throw new Error('Invalid SkillRet timing row ' + label);
      const throughput = rate.replace(/,/g, '');
      if (!/^\d+$/.test(throughput) || (name !== 'BM25' && !/^\d+$/.test(batch))) {
        throw new Error('Invalid SkillRet throughput row ' + label);
      }
      latency.set(name, {
        latencyMs: Number(ms),
        queriesPerSecond: Number(throughput),
        ...(name === 'BM25' ? {} : { throughputBatch: Number(batch) }),
      });
    }
    const splitModels = ['Qwen3-Embedding-0.6B', 'SkillRet-Embedding-0.6B', 'Qwen3-Embedding-8B', 'SkillRet-Embedding-8B'];
    const breakdown = splitModels.map((): Record<string, number> => ({}));
    board.parts = {};
    for (const row of split.rows.slice(2)) {
      const name = row[1];
      const suffix = name.replace(/[^a-zA-Z0-9]+/g, '');
      if (!suffix || row.length !== 11) throw new Error('Invalid SkillRet subcategory row');
      for (const [j, measure] of ['NDCG@10', 'Recall@10'].entries()) {
        const key = (j ? 'recall10' : 'ndcg10') + suffix;
        if (key in board.parts) throw new Error('Duplicate SkillRet category: ' + name);
        board.parts[key] = { name: name + ' ' + measure, group: measure, unit: '%', better: 'higher' };
        for (let i = 0; i < splitModels.length; i++) {
          const cell = row[3 + i + j * 4];
          if (!/^\d+(?:\.\d+)?$/.test(cell)) throw new Error('Invalid SkillRet subcategory score');
          breakdown[i][key] = Number(cell);
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(2)) {
      const raw = r[1]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const model = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
      const params = parseParamsBillions(r[2]);
      const ndcg5 = firstNum(r[3]);
      const ndcg10 = firstNum(r[4]);
      const ndcg15 = firstNum(r[5]);
      const recall5 = firstNum(r[6]);
      const recall10 = firstNum(r[7]);
      const recall15 = firstNum(r[8]);
      const completeness5 = firstNum(r[9]);
      const completeness10 = firstNum(r[10]);
      const completeness15 = firstNum(r[11]);
      if (ndcg10 === undefined) continue;
      const timingStats = latency.get(model);
      latency.delete(model);
      const index = splitModels.indexOf(model);
      rows.push({
        model: guardSnapshot(model),
        ...(params !== undefined ? { params } : {}),
        score: ndcg10,
        metrics: {
          ...(index >= 0 ? breakdown[index] : {}),
          ...timingStats,
          ...(ndcg5 !== undefined ? { ndcg5 } : {}),
          ...(ndcg15 !== undefined ? { ndcg15 } : {}),
          ...(recall5 !== undefined ? { recall5 } : {}),
          ...(recall10 !== undefined ? { recall10 } : {}),
          ...(recall15 !== undefined ? { recall15 } : {}),
          ...(completeness5 !== undefined ? { completeness5 } : {}),
          ...(completeness10 !== undefined ? { completeness10 } : {}),
          ...(completeness15 !== undefined ? { completeness15 } : {}),
        },
      });
    }
    if (latency.size) throw new Error('Unmatched SkillRet embedding timing models');
    return rows;
  },
};

export default board;
