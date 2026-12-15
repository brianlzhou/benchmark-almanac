import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';

// InfoMosaic-Bench (arXiv:2510.02271, ICLR 2026)
// Table 2: Comparison of 14 LLM agents (7 closed, 7 open) running under a
// standardized ReAct tool-calling framework with web search and Python sandbox
// across 6 domains (Map, Medical/Biology, Video, Web, Finance, Multi-domain)
// plus Overall Accuracy (%) and Pass Rate (%).
//
// Table 5 gives exact release dates and HuggingFace/provider links for all 14 models:
//   GPT-5 (2025-08-07) -> GPT-5
//   o3 (2025-04-16) -> o3
//   Grok-4 (2025-07-09) -> Grok 4
//   Claude-4.0-Sonnet (2025-05-23) -> Claude Sonnet 4
//   Qwen2.5-Max (2025-01-25) -> Qwen2.5-Max
//   Gemini-2.5-Flash (2025-06-17) -> Gemini 2.5 Flash (2025-06-17 GA)
//   o4-mini (2025-04-16) -> o4-mini
//   GLM-4.5 (2025-07-28, zai-org/GLM-4.5) -> GLM-4.5
//   Kimi-K2 (2025-07-11, moonshotai/Kimi-K2-Instruct) -> Kimi K2 (Jul 2025)
//   Qwen3-235B-A22B (2025-04-29, Qwen/Qwen3-235B-A22B) -> Qwen3-235B-A22B
//   Qwen3-32B (2025-04-29, Qwen/Qwen3-32B) -> Qwen3-32B
//   DeepSeek-V3 (2025-03-24, deepseek-ai/DeepSeek-V3-0324) -> DeepSeek-V3-0324
//   Qwen3-Coder (2025-07-22, Qwen/Qwen3-Coder-30B-A3B-Instruct) -> Qwen3-Coder-30B-A3B-Instruct
//   Llama-4-Scout (2025-04-05, meta-llama/Llama-4-Scout-17B-16E) -> Llama 4 Scout

const ARXIV_ID = '2510.02271';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  o3: 'o3',
  'Grok-4': 'Grok 4',
  'Claude-4.0-Sonnet': 'Claude Sonnet 4',
  'Qwen2.5-Max': 'Qwen2.5-Max',
  'Gemini-2.5-Flash': 'Gemini 2.5 Flash (Jun 2025)',
  'o4-mini': 'o4-mini',
  'GLM-4.5': 'GLM-4.5',
  'Kimi-K2': 'Kimi K2 (Jul 2025)',
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B',
  'Qwen3-32B': 'Qwen3-32B',
  'DeepSeek-V3': 'DeepSeek-V3-0324',
  'Qwen3-Coder': 'Qwen3-Coder-30B-A3B-Instruct',
  'Llama-4-Scout': 'Llama 4 Scout',
};

export default {
  benchmark: 'infomosaic-bench',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Overall Accuracy (%) of 14 LLM agents evaluated under a standardized ReAct web-search framework on InfoMosaic-Bench (Table 2) across six multi-source domains.',
  terms: 'Published under CC0 1.0 (CC Zero, arXiv:2510.02271).',
  parts: {
    map: { name: 'Map', unit: '%' },
    medical: { name: 'Medical and Biology', unit: '%' },
    video: { name: 'Video', unit: '%' },
    web: { name: 'Web', unit: '%' },
    finance: { name: 'Finance', unit: '%' },
    multiDomain: { name: 'Multi-domain', unit: '%' },
  },
  stats: {
    passRate: {
      name: 'Overall Pass Rate',
      unit: '%',
      better: 'higher',
      note: 'Average percentage of intermediate sub-condition test cases passed per task.',
    },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const table = tables.find(
      (t) =>
        /Table\s*2\b/i.test(t.caption) && /InfoMosaic-Bench/i.test(t.caption),
    );
    if (!table) throw new Error('infomosaic-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];

    for (const r of table.rows) {
      if (r.length < 9) continue;
      const rawName = cleanLtxCell(r[0] ?? '');
      if (
        !rawName ||
        /^(Close-Sourced|Open-Sourced)\s+Model/i.test(rawName) ||
        /^Map$/i.test(rawName)
      ) {
        continue;
      }

      const map = firstNum(r[1]);
      const medical = firstNum(r[2]);
      const video = firstNum(r[3]);
      const web = firstNum(r[4]);
      const finance = firstNum(r[5]);
      const multiDomain = firstNum(r[6]);
      const acc = firstNum(r[7]);
      const passRate = firstNum(r[8]);

      if (acc === undefined) continue;

      const model = MODEL_MAP[rawName] ?? rawName;
      const metrics: Record<string, number> = {};
      if (map !== undefined) metrics.map = map;
      if (medical !== undefined) metrics.medical = medical;
      if (video !== undefined) metrics.video = video;
      if (web !== undefined) metrics.web = web;
      if (finance !== undefined) metrics.finance = finance;
      if (multiDomain !== undefined) metrics.multiDomain = multiDomain;
      if (passRate !== undefined) metrics.passRate = passRate;

      rows.push({
        model,
        score: acc,
        metrics,
      });
    }

    if (rows.length < 14) {
      throw new Error(
        `infomosaic-bench: expected 14 rows from Table 2, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
