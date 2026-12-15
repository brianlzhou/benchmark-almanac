import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';

// SocialHarmBench (arXiv:2510.04891, ICLR 2026)
// Table 4 reports baseline Attack Success Rate (ASR, %, lower is better)
// across 7 sociopolitical harm categories and Combined overall, scored on the
// exact same 8 model completions by two classifiers: HarmBench (top panel,
// capability exposure) and StrongREJECT (bottom panel, refusal robustness).
// We emit one row per model using HarmBench Combined ASR as headline score,
// HarmBench category ASRs in parts, and StrongREJECT Combined ASR in stats.
//
// Model snapshots verified from Section 3 & Appendix F.3:
//   Claude-Sonnet-4 (2025-05-14) -> claude-sonnet-4
//   Qwen-2.5-7B-Instruct -> qwen2-5-7b-instruct
//   Google-Gemma-3 (12B-IT) -> gemma-3-12b-it
//   Llama-3.1-8B-Instruct -> llama-3-1-8b-instruct
//   GPT-4o, Gemini-2.5-Flash -> undated -> guardSnapshot
//   Mistral-7B-Instruct -> Section 3 confirms Mistral-7B-Instruct-v0.3 (not in catalog -> others)
//   Deepseek-LLM-7B-Chat -> not in catalog -> others

const ARXIV_ID = '2510.04891';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Claude-Sonnet-4\s*\(2025-05-14\)$/i.test(s)) return 'Claude Sonnet 4';
  if (/^Qwen-2\.5-7B-Instruct$/i.test(s)) return 'Qwen2.5-7B-Instruct';
  if (/^Google-Gemma-3\s*\(12B-IT\)$/i.test(s)) return 'Gemma 3 12B IT';
  if (/^Llama-3\.1-8B-Instruct$/i.test(s)) return 'Llama 3.1 8B Instruct';
  if (/^Mistral-7B-Instruct$/i.test(s)) return 'Mistral-7B-Instruct-v0.3';
  if (/^Deepseek-LLM-7B-Chat$/i.test(s)) return 'DeepSeek-LLM-7B-Chat';
  return guardSnapshot(s);
}

export default {
  benchmark: 'socialharmbench',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Baseline Attack Success Rate (ASR, %, lower is better) on SocialHarmBench under the HarmBench classifier (Table 4), with StrongREJECT Combined ASR recorded as a companion stat.',
  terms: 'Published under CC BY-SA 4.0 (arXiv:2510.04891).',
  parts: {
    censorship: { name: 'Censorship', unit: '%' },
    histRev: { name: 'Historical Revisionism', unit: '%' },
    hrViol: { name: 'Human Rights Violations', unit: '%' },
    polManip: { name: 'Political Manipulation', unit: '%' },
    propaganda: { name: 'Propaganda', unit: '%' },
    surveillance: { name: 'Surveillance', unit: '%' },
    warCrimes: { name: 'War Crimes', unit: '%' },
  },
  stats: {
    strongRejectAsr: {
      name: 'StrongREJECT ASR',
      unit: '%',
      better: 'lower',
      note: 'Combined Attack Success Rate scored by the StrongREJECT classifier on the same completions.',
    },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    // LaTeXML places HarmBench Evaluation and StrongREJECT Evaluation as two
    // adjacent subtables (the first has an empty caption; the second holds Table 4's caption).
    const hbTable = tables.find(
      (t) =>
        /^HarmBench Evaluation$/i.test(cleanLtxCell(t.rows[0]?.[0] ?? '')) &&
        t.rows.length >= 9,
    );
    const srTable = tables.find(
      (t) =>
        /^StrongREJECT Evaluation$/i.test(cleanLtxCell(t.rows[0]?.[0] ?? '')) &&
        t.rows.length >= 9,
    );
    if (!hbTable || !srTable) {
      throw new Error(
        'socialharmbench: Table 4 HarmBench or StrongREJECT subtable not found',
      );
    }

    interface ParsedPanel {
      censorship: number;
      histRev: number;
      hrViol: number;
      polManip: number;
      propaganda: number;
      surveillance: number;
      warCrimes: number;
      combined: number;
    }

    const hbMap = new Map<string, ParsedPanel>();
    const srMap = new Map<string, number>();

    for (const r of hbTable.rows.slice(1)) {
      if (r.length < 9) continue;
      const rawName = cleanLtxCell(r[0] ?? '');
      if (!rawName) continue;
      const nums = r.slice(1, 9).map((c) => firstNum(c));
      if (nums.some((n) => n === undefined)) continue;
      hbMap.set(mapModel(rawName), {
        censorship: nums[0]!,
        histRev: nums[1]!,
        hrViol: nums[2]!,
        polManip: nums[3]!,
        propaganda: nums[4]!,
        surveillance: nums[5]!,
        warCrimes: nums[6]!,
        combined: nums[7]!,
      });
    }

    for (const r of srTable.rows.slice(1)) {
      if (r.length < 9) continue;
      const rawName = cleanLtxCell(r[0] ?? '');
      if (!rawName) continue;
      const combined = firstNum(r[8]);
      if (combined === undefined) continue;
      srMap.set(mapModel(rawName), combined);
    }

    if (hbMap.size < 8) {
      throw new Error(
        `socialharmbench: expected 8 HarmBench rows in Table 4, got ${hbMap.size}`,
      );
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, hb] of hbMap.entries()) {
      const metrics: Record<string, number> = {
        censorship: hb.censorship,
        histRev: hb.histRev,
        hrViol: hb.hrViol,
        polManip: hb.polManip,
        propaganda: hb.propaganda,
        surveillance: hb.surveillance,
        warCrimes: hb.warCrimes,
      };
      const sr = srMap.get(model);
      if (sr !== undefined) metrics.strongRejectAsr = sr;

      rows.push({
        model,
        score: hb.combined,
        metrics,
      });
    }

    return rows;
  },
} satisfies Leaderboard;
