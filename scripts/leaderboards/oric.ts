import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.15695';

export default {
  benchmark: 'oric',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ORIC-Bench (arXiv:${ARXIV}, Table 12), licensed under CC BY 4.0.`,
  parts: {
    yesF1: { name: 'Label Yes F1', group: 'Class F1', unit: '%', better: 'higher' },
    noF1: { name: 'Label No F1', group: 'Class F1', unit: '%', better: 'higher' },
  },
  stats: {
    precision: { name: 'Overall Macro Precision', unit: '%', better: 'higher' },
    recall: { name: 'Overall Macro Recall', unit: '%', better: 'higher' },
    yesPredRate: { name: 'Yes Prediction Proportion (YP)', unit: '%', better: 'higher' },
  },
  headline:
    'Overall macro F1 score (%) across 2,000 present and absent object existence queries under contextual incongruity (averaged over four prompts) from Table 12 of ORIC-Bench (arXiv:2509.15695), with Label Yes and Label No F1 in parts and macro precision, recall, and yes-prediction proportion (YP) in stats.',
  aliases: {
    'GPT-5-2025-08-07': 'gpt-5',
    'Llama-3.2-11B-Vision': 'llama-3-2-11b',
    'Chameleon-7B': 'chameleon-7b',
    'VILA1.5-13B': 'vila1-5-13b',
    'GLM-4v-9B': 'glm-4v-9b',
    'Phi-3.5-Vision-Instruct': 'phi-3-5-vision-instruct',
    'InternLM-XComposer2.5-7B': 'internlm-xcomposer2-5-7b',
    'SmolVLM2-2.2B-Instruct': 'smolvlm2-2-2b-instruct',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'Molmo-7B-D-0924': 'molmo-7b-d',
    'LLaVA-v1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
    'Janus-Pro-7B': 'janus-pro-7b',
    'InternVL3-9B': 'internvl3-9b',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Fuyu-8B': 'fuyu-8b',
    'Emu3-Chat': 'emu3-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 12\b/i.test(tbl.caption) && /Full Experimental Results on ORIC-Bench/i.test(tbl.caption),
    );
    if (!t) throw new Error('oric: Table 12 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 11) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 11).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: raw,
        score: v[2],
        metrics: {
          yesF1: v[6],
          noF1: v[9],
          precision: v[0],
          recall: v[1],
          yesPredRate: v[3],
        },
      });
    }
    if (rows.length !== 20) throw new Error(`oric: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
