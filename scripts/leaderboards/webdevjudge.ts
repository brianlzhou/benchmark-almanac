import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxSpanTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.18560';

// Appendix C.1 confirms DeepSeek-V3-0324 and DeepSeek-R1-0528.
// Qwen3-235B/30B and Kimi-K2 do not specify Apr-2025 vs 2507 or 0711 vs 0905 snapshots.
const MODEL_MAP: Record<string, string> = {
  'Qwen-2.5-VL-72B-Inst.': 'Qwen2.5-VL-72B-Instruct',
  'Kimi-K2-Inst.': 'Kimi-K2-Instruct',
  'Qwen3-235B-A22B-Inst.': 'Qwen3-235B-A22B-Instruct (version unspecified)',
  'Qwen3-30B-A3B-Inst.': 'Qwen3-30B-A3B-Instruct (version unspecified)',
  'Qwen3-30B-A3B-Think.': 'Qwen3-30B-A3B-Thinking (version unspecified)',
  'Qwen2.5-32B-Inst.': 'Qwen2.5-32B-Instruct',
  'Qwen2.5-14B-Inst.': 'Qwen2.5-14B-Instruct',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'Claude-3.7-Sonnet': 'Claude 3.7 Sonnet',
};

export default {
  benchmark: 'webdevjudge',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from WebDevJudge (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline:
    'Average agreement rate (%) with human web development preference judgments under Pairwise and Single answer grading in Table 3, with per-category agreement rates in parts.',
  aliases: {
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  parts: {
    digitalDesign: { name: 'Digital Design', group: 'Category' },
    gameAndApp: { name: 'Game and App Development', group: 'Category' },
    webAndSpecial: { name: 'Web and Specialized Technologies', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find(
      (x) => /Table\s*3\b/i.test(x.caption) && /Agreement Rate/i.test(x.caption),
    );
    if (!t) throw new Error('webdevjudge: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let section: 'non-reasoning' | 'reasoning' | 'other' = 'non-reasoning';

    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Non-reasoning Models/i.test(raw)) {
        section = 'non-reasoning';
        continue;
      }
      if (/^Reasoning Models/i.test(raw)) {
        section = 'reasoning';
        continue;
      }
      if (/^(Agentic|Human|Vanilla)/i.test(raw)) {
        if (/^(Agentic|Human)/i.test(raw)) section = 'other';
        continue;
      }
      if (section === 'other' || isRefRow(raw)) continue;

      const ddSingle = firstNum(r[1]);
      const ddPair = firstNum(r[2]);
      const gaSingle = firstNum(r[3]);
      const gaPair = firstNum(r[4]);
      const wsSingle = firstNum(r[5]);
      const wsPair = firstNum(r[6]);
      const avgSingle = firstNum(r[7]);
      const avgPair = firstNum(r[8]);
      if (avgPair === undefined || avgSingle === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const thinkTag =
        section === 'reasoning' && /Claude/i.test(model) ? ' (thinking)' : '';

      const pairMetrics: Record<string, number> = {};
      if (ddPair !== undefined) pairMetrics.digitalDesign = ddPair;
      if (gaPair !== undefined) pairMetrics.gameAndApp = gaPair;
      if (wsPair !== undefined) pairMetrics.webAndSpecial = wsPair;
      rows.push({
        model,
        setting: `Pairwise${thinkTag}`,
        score: avgPair,
        metrics: pairMetrics,
      });

      const singleMetrics: Record<string, number> = {};
      if (ddSingle !== undefined) singleMetrics.digitalDesign = ddSingle;
      if (gaSingle !== undefined) singleMetrics.gameAndApp = gaSingle;
      if (wsSingle !== undefined) singleMetrics.webAndSpecial = wsSingle;
      rows.push({
        model,
        setting: `Single${thinkTag}`,
        score: avgSingle,
        metrics: singleMetrics,
      });
    }

    if (rows.length < 34) throw new Error(`webdevjudge: expected 34 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
