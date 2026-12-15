import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2608.02441';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'acworld',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from ACWorld Benchmark (arXiv:2608.02441, Table 4), arXiv perpetual non-exclusive license.',
  parts: {
    buyer: { name: 'Capability Coverage Buyer', group: 'Capability Coverage', unit: '%', better: 'higher' },
    merchant: { name: 'Capability Coverage Merchant', group: 'Capability Coverage', unit: '%', better: 'higher' },
    large_catalog_overall: { name: 'Large Catalog Overall', group: 'Large Catalog', unit: '%', better: 'higher' },
    large_catalog_buyer: { name: 'Large Catalog Buyer', group: 'Large Catalog', unit: '%', better: 'higher' },
    large_catalog_merchant: { name: 'Large Catalog Merchant', group: 'Large Catalog', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Capability Coverage track score (%) across 200 commercial transaction tasks from Table 4 of ACWorld Benchmark (arXiv:2608.02441, released August 3, 2026), with Buyer, Merchant, and 60-task Large Catalog track scores in parts. Higher is better. Paper predates the August 13, 2026 DeepSeek-V4-Pro update, so DeepSeek-V4-Pro maps to the April 2026 release.',
  aliases: {
    'GPT-5.6 Sol': 'gpt-5-6-sol',
    'Gemini 3.6 Flash': 'gemini-3-6-flash',
    'Gemini 3.5 Flash': 'gemini-3-5-flash',
    'Kimi K3': 'kimi-k3',
    'GPT-5.6 Terra': 'gpt-5-6-terra',
    'Claude Sonnet 5': 'claude-sonnet-5',
    'Qwen3.5 Plus': 'qwen3-5-plus',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'Mistral Medium 3.5': 'mistral-medium-3-5',
    'GPT-5.6 Luna': 'gpt-5-6-luna',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 4:\s*Results for the two ACWorld Benchmark tracks/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5.6 Sol'),
    );
    if (!tbl) throw new Error('acworld: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || model === 'Model' || isRefRow(model)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 11) continue;
      const [overall, buyer, merchant, , , , , , lcOverall, lcBuyer, lcMerchant] = nums;
      rows.push({
        model,
        score: overall,
        metrics: {
          buyer,
          merchant,
          large_catalog_overall: lcOverall,
          large_catalog_buyer: lcBuyer,
          large_catalog_merchant: lcMerchant,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`acworld: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
