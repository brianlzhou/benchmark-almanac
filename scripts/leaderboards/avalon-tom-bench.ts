import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.09638';

// Exact checkpoints documented in Table 11
const MODEL_MAP: Record<string, string> = {
  'Qwen3-4B-Think': 'Qwen3-4B-Thinking-2507',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.3',
  'Llama-3-8B': 'Llama-3-8B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.2-1B': 'Llama-3.2-1B-Instruct',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Gemma-3-4B': 'Gemma-3-4B-it',
  'Gemma-3-27B': 'Gemma-3-27B-it',
  'OLMo-2-7B': 'OLMo-2-7B-Instruct',
  'Granite-3.3-8B': 'Granite-3.3-8B-Instruct',
  'Phi-3.5-mini': 'Phi-3.5-mini-instruct',
  'Ministral-3-14B': 'Ministral 3 14B',
};

const leaderboard: Leaderboard = {
  benchmark: 'avalon-tom-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Average accuracy (%) across four theory-of-mind abilities on the 408-item balanced set (Table 1)',
  terms: `Scores parsed from Table 1 of the Avalon-ToM-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    perspectiveTaking: { name: 'Perspective-Taking', note: 'Epistemic inference accuracy (%)' },
    strategicSignaling: { name: 'Strategic Signaling', note: 'Epistemic action accuracy (%)' },
    intentionAttribution: { name: 'Intention Attribution', note: 'Motivational inference accuracy (%)' },
    tacitCoordination: { name: 'Tacit Coordination', note: 'Motivational action accuracy (%)' },
  },
  stats: {
    rulesAcc: { name: 'Rules', note: 'Game-rules verification accuracy (%)', unit: '%', better: 'higher' },
    avgMacroF1: { name: 'Avg Macro-F1', note: 'Average macro-F1 across the four abilities (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Perspective-Taking/i.test(r.join(' '))));
    if (!t) throw new Error('avalon-tom-bench: Table 1 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 12) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|average)$/i.test(raw)) continue;
      const avgAcc = firstNum(r[10] ?? '');
      if (avgAcc === undefined) continue;

      const model = MODEL_MAP[raw] ?? guardSnapshot(raw, 'Avalon-ToM-Bench');
      const metrics: Record<string, number> = {};
      const rules = firstNum(r[1] ?? '');
      const pt = firstNum(r[2] ?? '');
      const ss = firstNum(r[4] ?? '');
      const ia = firstNum(r[6] ?? '');
      const tc = firstNum(r[8] ?? '');
      const f1 = firstNum(r[11] ?? '');
      if (pt !== undefined) metrics.perspectiveTaking = round2(pt);
      if (ss !== undefined) metrics.strategicSignaling = round2(ss);
      if (ia !== undefined) metrics.intentionAttribution = round2(ia);
      if (tc !== undefined) metrics.tacitCoordination = round2(tc);
      if (rules !== undefined) metrics.rulesAcc = round2(rules);
      if (f1 !== undefined) metrics.avgMacroF1 = round2(f1);

      out.push({
        model,
        score: round2(avgAcc),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
