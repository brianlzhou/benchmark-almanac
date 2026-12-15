import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.19461';

export default {
  benchmark: 'mm-np-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MM-NP-Bench (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  aliases: {
    'GPT-4o-1120': 'gpt-4o-nov-2024',
  },
  headline:
    'Overall Success Rate (SR, %) across all five combinatorial optimization problem groups from Table 1, with per-group Success Rate in parts and Overall and per-group Quality Ratio (QR) in stats.',
  parts: {
    constraint: { name: 'Constraint SR', group: 'Problem Group' },
    covering: { name: 'Covering SR', group: 'Problem Group' },
    partition: { name: 'Partition SR', group: 'Problem Group' },
    subgraph: { name: 'Subgraph SR', group: 'Problem Group' },
    path: { name: 'Path SR', group: 'Problem Group' },
  },
  stats: {
    overallQr: { name: 'Overall Quality Ratio (QR)', unit: '%', better: 'higher' },
    constraintQr: { name: 'Constraint QR', unit: '%', better: 'higher' },
    coveringQr: { name: 'Covering QR', unit: '%', better: 'higher' },
    partitionQr: { name: 'Partition QR', unit: '%', better: 'higher' },
    subgraphQr: { name: 'Subgraph QR', unit: '%', better: 'higher' },
    pathQr: { name: 'Path QR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /MM-NP-Bench/i.test(x.caption),
    );
    if (!t1) throw new Error('mm-np-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let inOpenGroup = false;
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Open-Source LLMs' || raw === 'Proprietary LLMs') {
        inOpenGroup = raw === 'Open-Source LLMs';
        continue;
      }
      if (!raw || isRefRow(raw) || /Proprietary|Open-Source/i.test(raw)) continue;

      const sr = firstNum(r[11]);
      if (sr === undefined) continue;

      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['constraint', 1],
        ['constraintQr', 2],
        ['covering', 3],
        ['coveringQr', 4],
        ['partition', 5],
        ['partitionQr', 6],
        ['subgraph', 7],
        ['subgraphQr', 8],
        ['path', 9],
        ['pathQr', 10],
        ['overallQr', 12],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      rows.push({
        model,
        score: round(sr, 2),
        // Section 4.4 calls a row in the proprietary block open-source.
        // Keep the explicit open group and the unambiguous proprietary example.
        ...(inOpenGroup ? { open: true } : raw === 'Gemini-3.0-Flash' ? { open: false } : {}),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`mm-np-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
