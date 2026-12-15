import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.13259';

function mapModel(raw: string, isLora: boolean): string {
  const s = cleanLtxCell(raw);
  if (isLora) return `${s}+GeoX-LoRA`;
  if (s === 'DeepSeek-VL-7B') return 'DeepSeek-VL-7B-Chat';
  if (s === 'LLaVA-One-Vision-7B') return 'LLaVA-OneVision 7B';
  if (s === 'MS-Phi3d5') return 'Phi-3.5-vision-instruct';
  if (s === 'Qwen2.5VL-3B') return 'Qwen2.5-VL-3B';
  if (s === 'Qwen2.5VL-7B') return 'Qwen2.5-VL-7B';
  if (s === 'Qwen2.5VL-32B') return 'Qwen2.5-VL-32B';
  if (s === 'Qwen2.5VL-72B') return 'Qwen2.5-VL-72B';
  if (s === 'Qwen2VL-2B') return 'Qwen2-VL-2B';
  if (s === 'Qwen2VL-7B') return 'Qwen2-VL-7B-Instruct';
  if (s === 'Qwen2VL-72B') return 'Qwen2-VL-72B-Instruct';
  if (s === 'Claude-Sonnet-4') return 'Claude Sonnet 4';
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  return s;
}

export default {
  benchmark: 'geox-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GeoX-Bench (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    poseFixed: { name: 'Pose Estimation (Fixed)', group: 'Pose Estimation', unit: '%', better: 'higher' },
    poseRand: { name: 'Pose Estimation (Random)', group: 'Pose Estimation', unit: '%', better: 'higher' },
    locPrior: { name: 'Localization (w/ Prior)', group: 'Localization', unit: '%', better: 'higher' },
    locNoPrior: { name: 'Localization (w/o Prior)', group: 'Localization', unit: '%', better: 'higher' },
    imRnd: { name: 'Intra-Map Random', group: 'Map Selection', unit: '%', better: 'higher' },
    cmRegular: { name: 'Cross-Map Standard', group: 'Map Selection', unit: '%', better: 'higher' },
    cmRnd: { name: 'Cross-Map Random', group: 'Map Selection', unit: '%', better: 'higher' },
  },
  headline:
    'Average accuracy (%) across all seven Pose Estimation, Localization, and Intra/Cross-Map Selection tasks in Table 1 of GeoX-Bench (arXiv:2511.13259), with per-task accuracies in parts. Higher is better. Random Selection is excluded, undated Gemini 2.5 Pro and GPT-4o are guarded, and LoRA-tuned models remain separate from off-the-shelf checkpoints.',
  aliases: {
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'InternVL2-2B': 'internvl2-2b',
    'InternVL2-4B': 'internvl2-4b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2-40B': 'internvl2-40b',
    'InternVL2-76B': 'internvl2-llama3-76b',
    'InternVL3-2B': 'internvl3-2b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-78B': 'internvl3-78b',
    'LLaVA-OneVision 7B': 'llava-onevision-7b',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'Claude Sonnet 4': 'claude-sonnet-4',
    o3: 'o3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Pose Estimation/i.test(r.join(' ')) && /Localization/i.test(r.join(' '))),
    );
    if (!t) throw new Error('geox-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      // Note row 23 (Qwen2VL-72B) has 9 cols (missing Type column), others have 10 cols.
      let type = '';
      let rawModel = '';
      let numCells: string[] = [];
      if (r.length >= 10) {
        type = cleanLtxCell(r[0]);
        rawModel = cleanLtxCell(r[1]);
        numCells = r.slice(2, 10);
      } else if (r.length === 9) {
        rawModel = cleanLtxCell(r[0]);
        numCells = r.slice(1, 9);
      } else {
        continue;
      }
      if (!rawModel || /Random/i.test(type) || /Random/i.test(rawModel)) continue;
      const nums = numCells.map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const isLora = /LoRA/i.test(type);
      rows.push({
        model: mapModel(rawModel, isLora),
        score: v[7],
        metrics: {
          poseFixed: v[0],
          poseRand: v[1],
          locPrior: v[2],
          locNoPrior: v[3],
          imRnd: v[4],
          cmRegular: v[5],
          cmRnd: v[6],
        },
      });
    }
    if (rows.length !== 29) throw new Error(`geox-bench: expected 29 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
