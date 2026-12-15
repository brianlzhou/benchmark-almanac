import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.07986';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Qwen3-VL-235B') return guardSnapshot('Qwen3-VL-235B');
  if (s === 'Claude-Sonnet-4.5') return 'Claude Sonnet 4.5';
  return s;
}

export default {
  benchmark: 'vulca-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VULCA-Bench (arXiv:${ARXIV}, Table 7), licensed under CC BY 4.0.`,
  parts: {
    l1L2: { name: 'L1-L2 Surface Coverage', group: 'Cultural Depth', unit: 'score', better: 'higher' },
    l3L5: { name: 'L3-L5 Deep Cultural Coverage', group: 'Cultural Depth', unit: 'score', better: 'higher' },
  },
  stats: {
    depthDrop: { name: 'Depth Drop (L1-L2 minus L3-L5)', unit: 'score', better: 'lower' },
  },
  headline:
    'Dimension Coverage Rate (DCR, 0 to 100 score) across 336 cross-cultural artwork critiques on VULCA-Bench in Table 7 of arXiv:2601.07986, with L1-L2 and L3-L5 coverage in parts and depth drop in stats. Higher is better. Undated Gemini 2.5 Pro, GPT-4o, and variant-unspecified Qwen3-VL-235B are guarded.',
  aliases: {
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /L1-L2/i.test(r.join(' ')) && /DCR/i.test(r.join(' '))),
    );
    if (!t) throw new Error('vulca-bench: Table 7 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 5) continue;
      const raw = cleanLtxCell(r[0]);
      const l1L2 = firstNum(r[1]);
      const l3L5 = firstNum(r[2]);
      const depthDrop = firstNum(r[3]);
      const dcr = firstNum(r[4]);
      if (!raw || l1L2 === undefined || l3L5 === undefined || depthDrop === undefined || dcr === undefined) continue;
      rows.push({
        model: mapModel(raw),
        score: dcr,
        metrics: { l1L2, l3L5, depthDrop },
      });
    }
    if (rows.length !== 5) throw new Error(`vulca-bench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
