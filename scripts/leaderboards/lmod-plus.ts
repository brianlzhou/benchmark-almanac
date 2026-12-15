import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.25620';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'InternVL-1.5-2B') return 'Mini-InternVL-Chat-2B-V1-5';
  if (s === 'InternVL-1.5-4B') return 'Mini-InternVL-Chat-4B-V1-5';
  if (s === 'InternVL-2.0-2B') return 'InternVL2-2B';
  if (s === 'InternVL-2.0-4B') return 'InternVL2-4B';
  if (s === 'InternVL-2.0-8B') return 'InternVL2-8B';
  if (s === 'InternVL-2.5-2B') return 'InternVL2.5-2B';
  if (s === 'InternVL-2.5-4B') return 'InternVL2.5-4B';
  if (s === 'InternVL-2.5-8B') return 'InternVL2.5-8B';
  if (s === 'InternVL-2.5-2B-MPO') return 'InternVL2.5-2B-MPO';
  if (s === 'InternVL-2.5-4B-MPO') return 'InternVL2.5-4B-MPO';
  if (s === 'InternVL-2.5-8B-MPO') return 'InternVL2.5-8B-MPO';
  if (s === 'LLaVA-1.5-7B') return 'LLaVA-v1.5-7B';
  // Appendix H.4 explicitly refers to this row as LLaVA-1.6-7B-Mistral
  if (s === 'LLaVA-Mistral-7B') return 'LLaVA-v1.6-Mistral-7B';
  if (s === 'LLaVA-Vicuna-7B') return 'LLaVA-v1.6-Vicuna-7B';
  if (s === 'LLaVA-Vicuna-13B') return 'LLaVA-v1.6-Vicuna-13B';
  if (s === 'Qwen-3B') return 'Qwen-3B (model family unspecified)';
  if (s === 'Qwen-7B') return 'Qwen-7B (model family unspecified)';
  return s;
}

export default {
  benchmark: 'lmod-plus',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LMOD+ (arXiv:${ARXIV}, Table 3), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    anatPrec: { name: 'Anatomical Precision', group: 'Anatomical Recognition', unit: '%', better: 'higher' },
    anatRec: { name: 'Anatomical Recall', group: 'Anatomical Recognition', unit: '%', better: 'higher' },
    anatF1: { name: 'Anatomical F1', group: 'Anatomical Recognition', unit: '%', better: 'higher' },
    anatHr: { name: 'Hallucination Resistance', group: 'Anatomical Recognition', unit: '%', better: 'higher' },
    diagBinary: { name: 'Diagnosis Binary Acc', group: 'Diagnosis Analysis', unit: '%', better: 'higher' },
    diagMulti: { name: 'Diagnosis Multi-Class Acc', group: 'Diagnosis Analysis', unit: '%', better: 'higher' },
    staging: { name: 'Staging Accuracy', group: 'Staging Assessment', unit: '%', better: 'higher' },
    demoSex: { name: 'Sex Accuracy', group: 'Demographics Prediction', unit: '%', better: 'higher' },
    demoAge: { name: 'Age Accuracy', group: 'Demographics Prediction', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean (%) of the four core clinical metrics (Anatomical Recognition F1, Diagnosis Binary Accuracy, Diagnosis Multi-Class Accuracy, and Staging Accuracy, scaled from 0 to 1 into percentages) across all 21 MLLMs with complete clinical evaluations in Table 3 of LMOD+ (arXiv:2509.25620), with all nine task metrics in parts. Higher is better. Random, Average, and models missing clinical tasks (GPT-4o, Med-Flamingo, and DeepSeek-VL2-Small) are excluded, and unspecified Qwen-3B and Qwen-7B labels are guarded.',
  aliases: {
    'Yi-VL-6B': 'yi-vl-6b',
    'Mini-InternVL-Chat-2B-V1-5': 'mini-internvl-chat-2b-v1-5',
    'Mini-InternVL-Chat-4B-V1-5': 'mini-internvl-chat-4b-v1-5',
    'InternVL2-2B': 'internvl2-2b',
    'InternVL2-4B': 'internvl2-4b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2.5-2B': 'internvl2-5-2b',
    'InternVL2.5-4B': 'internvl2-5-4b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL2.5-2B-MPO': 'internvl2-5-2b-mpo',
    'InternVL2.5-4B-MPO': 'internvl2-5-4b-mpo',
    'InternVL2.5-8B-MPO': 'internvl2-5-8b-mpo',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.6-Mistral-7B': 'llava-v1-6-mistral-7b',
    'LLaVA-v1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b',
    'LLaVA-v1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'DeepSeek-VL2-Tiny': 'deepseek-vl2-tiny',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /LMOD/i.test(tbl.caption),
    );
    if (!t) throw new Error('lmod-plus: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 10) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /^(Random|Average|Note:|.*Series)$/i.test(rawModel)) continue;
      const nums = r.slice(1, 10).map(firstNum);
      // Skip incomplete rows (Med-Flamingo, GPT-4o, DeepSeek-VL2-Small) to avoid subset averaging
      if (nums.some((x) => x === undefined)) continue;
      const v = (nums as number[]).map((x) => round(x * 100, 2));
      const score = round((v[2] + v[4] + v[5] + v[6]) / 4, 2);
      rows.push({
        model: mapModel(rawModel),
        score,
        metrics: {
          anatPrec: v[0],
          anatRec: v[1],
          anatF1: v[2],
          anatHr: v[3],
          diagBinary: v[4],
          diagMulti: v[5],
          staging: v[6],
          demoSex: v[7],
          demoAge: v[8],
        },
      });
    }
    if (rows.length !== 21) throw new Error(`lmod-plus: expected 21 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
