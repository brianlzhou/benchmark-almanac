import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2610.04118';

// Table 11 does not specify whether Claude-4 is Opus or Sonnet, or whether Qwen3-Next-80B is
// Instruct or Thinking, so both remain guarded. Gemini-2.5-Pro and DeepSeek-R1 are undated.
const MODEL_MAP: Record<string, string> = {
  'Claude-4': 'Claude-4 (variant unspecified)',
  'Qwen3-Next-80B': 'Qwen3-Next-80B (variant unspecified)',
  'Llama-4-Mav-17B': 'Llama-4-Maverick',
  'Llama-4-Scout-17B': 'Llama-4-Scout',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Llama-3.2-90B': 'Llama-3.2-90B',
};

export default {
  benchmark: 'longsocialbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LongSocialBench (arXiv:${ARXIV}) HTML Tables 3 and 13, licensed under CC BY 4.0.`,
  headline: 'Full-benchmark micro accuracy (%) over all 1,462 questions under Full-context, CoT, and LLM-as-retriever workflows from Table 13, with the six capability surface accuracies from Table 3 in parts.',
  aliases: {
    'Llama-4-Maverick': 'llama-4-maverick',
    'Llama-4-Scout': 'llama-4-scout',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3.2-90B': 'llama-3-2-90b',
  },
  parts: {
    c1: { name: 'C1 Local Social Meaning', group: 'Capability Surface' },
    c2: { name: 'C2 Reply-Pair Interaction', group: 'Capability Surface' },
    c3: { name: 'C3 Collective Structure', group: 'Capability Surface' },
    c4: { name: 'C4 Temporal Dynamics', group: 'Capability Surface' },
    c5: { name: 'C5 Participant Profile', group: 'Capability Surface' },
    c6: { name: 'C6 Cross-Subdiscussion Variation', group: 'Capability Surface' },
  },
  stats: {
    capabilityMacroAvg: { name: 'Capability Macro Mean', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Per-model capability accuracy under Baseline and CoT/i.test(x.caption),
    );
    const t13 = tables.find(
      (x) => /Table 13\b/i.test(x.caption) && /Per-model accuracy on three representative workflows/i.test(x.caption),
    );
    if (!t3 || !t13) throw new Error('longsocialbench: Table 3 or Table 13 not found');

    const capByModel = new Map<string, { full: Record<string, number>; cot: Record<string, number> }>();
    const capKeys = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw.startsWith('(') || /^Mean\b/i.test(raw) || isRefRow(raw)) continue;
      if (firstNum(r[1]) === undefined) continue;
      const fullM: Record<string, number> = {};
      const cotM: Record<string, number> = {};
      for (let i = 0; i < 6; i++) {
        const fv = firstNum(r[1 + i]);
        if (fv !== undefined) fullM[capKeys[i]] = round(fv, 1);
        const cv = firstNum(r[8 + i]);
        if (cv !== undefined) cotM[capKeys[i]] = round(cv, 1);
      }
      const fAvg = firstNum(r[7]);
      if (fAvg !== undefined) fullM.capabilityMacroAvg = round(fAvg, 1);
      const cAvg = firstNum(r[14]);
      if (cAvg !== undefined) cotM.capabilityMacroAvg = round(cAvg, 1);
      capByModel.set(raw, { full: fullM, cot: cotM });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t13.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw.startsWith('(') || /^Mean\b/i.test(raw) || isRefRow(raw)) continue;
      const fullScore = firstNum(r[1]);
      const cotScore = firstNum(r[2]);
      const llmrScore = firstNum(r[3]);
      if (fullScore === undefined || cotScore === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true });
      const caps = capByModel.get(raw);

      rows.push({
        model,
        setting: 'Full-context',
        score: round(fullScore, 1),
        metrics: caps?.full,
      });
      rows.push({
        model,
        setting: 'CoT',
        score: round(cotScore, 1),
        metrics: caps?.cot,
      });
      if (llmrScore !== undefined) {
        rows.push({
          model,
          setting: 'LLM-as-retriever',
          score: round(llmrScore, 1),
        });
      }
    }

    if (rows.length < 54) throw new Error(`longsocialbench: expected 54 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
