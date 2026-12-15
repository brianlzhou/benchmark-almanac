import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.12477';

// Section 4.1 explicitly names the evaluated models, and Table 1 lists exact Instruct/Thinking
// variants for all five Qwen3-VL models. MiMo-VL-7B-RL and MiMo-VL-7B-SFT cite arXiv:2506.03569.
export default {
  benchmark: 'sis-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SIS-Bench (arXiv:${ARXIV}) HTML Table 1 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall accuracy (%) across 13 embodied UAV spatial cognition and self-awareness tasks on 4.8K test questions from Table 1, with stage averages and all 13 task accuracies in parts.',
  aliases: {
    'Gemini-3-Flash': 'gemini-3-flash',
    'Kimi-2.5': 'kimi-k2-5',
    'Doubao-Seed-1.8': 'doubao-seed-1-8',
    'Qwen3.5-Plus': 'qwen3-5-plus',
    'GPT-5.4': 'gpt-5-4',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-4B-Instruct': 'qwen3-vl-4b-instruct',
    'Qwen3-VL-30B-A3B-Instruct': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-2B-Instruct': 'qwen3-vl-2b-instruct',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'Step3-VL-10B': 'step3-vl-10b',
    'MiMo-VL-7B-RL': 'mimo-vl-7b-rl',
    'MiMo-VL-7B-SFT': 'mimo-vl-7b-sft',
    'GLM-4.6V-Flash-9B': 'glm-4-6v-flash',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
  },
  parts: {
    perc: { name: 'Perception Average', group: 'Stage' },
    percMem: { name: 'Perception and Memory Average', group: 'Stage' },
    objExist: { name: 'Object Existence', group: 'Spatial Cognition' },
    objAttr: { name: 'Object Attribute', group: 'Spatial Cognition' },
    relDir: { name: 'Relative Direction', group: 'Spatial Cognition' },
    landOrder: { name: 'Landmark Order', group: 'Spatial Cognition' },
    landRecall: { name: 'Landmark Recall', group: 'Spatial Cognition' },
    posRel: { name: 'Positional Relationship', group: 'Spatial Cognition' },
    spatConsist: { name: 'Spatial Consistency', group: 'Spatial Cognition' },
    stConsist: { name: 'Spatio-Temporal Consistency', group: 'Spatial Cognition' },
    actRecog: { name: 'Action Recognition', group: 'Self-Awareness' },
    actSeq: { name: 'Action Sequence', group: 'Self-Awareness' },
    actRecall: { name: 'Action Recall', group: 'Self-Awareness' },
    actPred: { name: 'Action Prediction', group: 'Self-Awareness' },
    pathPlan: { name: 'Path Planning', group: 'Self-Awareness' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /Performance on SIS-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('sis-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (raw === 'Proprietary Models') open = false;
      if (raw === 'Open-source Models') open = true;
      if (!raw || /^Human\b/i.test(raw) || isRefRow(raw)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['perc', 1], ['percMem', 2],
        ['objExist', 4], ['objAttr', 5], ['relDir', 6], ['landOrder', 7],
        ['landRecall', 8], ['posRel', 9], ['spatConsist', 10], ['stConsist', 11],
        ['actRecog', 12], ['actSeq', 13], ['actRecall', 14], ['actPred', 15], ['pathPlan', 16],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }

      rows.push({
        model: guardSnapshot(raw),
        open,
        score: round(score, 1),
        metrics,
      });
    }

    if (rows.length < 26) throw new Error(`sis-bench: expected 26 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
