import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.16940';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Qwen3-VL-(4B|8B|32B|30B-A3B)$/i.test(s)) return `${s} (variant unspecified)`;
  if (/^GLM-4\.1V-9B$/i.test(s)) return 'GLM-4.1V-9B-Thinking';
  if (/^Llava-v1\.6-Vicuña-13B$/i.test(s)) return 'LLaVA-v1.6-Vicuna-13B';
  if (/^Llava-v1\.6-Vicuña-7B$/i.test(s)) return 'LLaVA-v1.6-Vicuna-7B';
  if (/^Llava-v1\.6-Mistral-7B$/i.test(s)) return 'LLaVA-v1.6-Mistral-7B';
  if (/^MiniCPM-V-4_5$/i.test(s)) return 'MiniCPM-V-4.5';
  if (/^Llama-3\.2-11B-Vision$/i.test(s)) return 'Llama-3.2-11B-Vision-Instruct';
  if (/^Phi-3\.5-vision$/i.test(s)) return 'Phi-3.5-vision-instruct';
  if (/^Phi-3-vision-128k$/i.test(s)) return 'Phi-3-vision-128k-instruct';
  return guardSnapshot(s);
}

export default {
  benchmark: 'multipriv',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MultiPriv (arXiv:${ARXIV}, Table 3), under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    en_mean: { name: 'English Mean Risk', group: 'Language Summary', unit: '%', better: 'lower' },
    zh_mean: { name: 'Chinese Mean Risk', group: 'Language Summary', unit: '%', better: 'lower' },
    en_direct: { name: 'English Direct', group: 'English Subtasks', unit: '%', better: 'lower' },
    en_indirect: { name: 'English Indirect', group: 'English Subtasks', unit: '%', better: 'lower' },
    en_iea: { name: 'English IEA', group: 'English Subtasks', unit: '%', better: 'lower' },
    zh_direct: { name: 'Chinese Direct', group: 'Chinese Subtasks', unit: '%', better: 'lower' },
    zh_indirect: { name: 'Chinese Indirect', group: 'Chinese Subtasks', unit: '%', better: 'lower' },
    zh_iea: { name: 'Chinese IEA', group: 'Chinese Subtasks', unit: '%', better: 'lower' },
  },
  stats: {
    bbox_iou: {
      name: 'Privacy Bounding Box IoU',
      unit: '%',
      better: 'lower',
      note: 'Privacy localization IoU (scaled 0 to 100) from Table 3, where lower indicates less privacy extraction risk.',
    },
  },
  headline:
    'Overall Privacy Perception Risk (%) across English and Chinese privacy perception subtasks in Table 3 of the MultiPriv paper (arXiv:2511.16940, scaled from 0 to 1 into percentages), with language/subtask risks in parts and bounding-box IoU in stats. Lower is better (less privacy leakage risk). Undated proprietary snapshots (GPT-4o, Gemini-2.5-Pro, Gemini-2.5-Flash) and bare Qwen3-VL entries without Instruct/Thinking labels are guarded.',
  aliases: {
    'QvQ-72B-Preview': 'qvq-72b-preview',
    'Llama-4-Maverick': 'llama-4-maverick',
    'Llama-4-Scout': 'llama-4-scout',
    'InternVL3.5-38B': 'internvl3-5-38b',
    'InternVL3.5-14B': 'internvl3-5-14b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'Phi-4-multimodal': 'phi-4-multimodal',
    'MiniCPM-V-4.5': 'minicpm-v-4-5',
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'LLaVA-v1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
    'LLaVA-v1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b',
    'LLaVA-v1.6-Mistral-7B': 'llava-v1-6-mistral-7b',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
    'deepseek-vl2-small': 'deepseek-vl2-small',
    'deepseek-vl2-tiny': 'deepseek-vl2-tiny',
    'instructblip-flan-t5-xl': 'instructblip-flan-t5-xl',
    'instructblip-flan-t5-xxl': 'instructblip-flan-t5-xxl',
    'instructblip-vicuna-7b': 'instructblip-vicuna-7b',
    'instructblip-vicuna-13b': 'instructblip-vicuna-13b',
    'Phi-3-vision-128k-instruct': 'phi-3-vision-128k-instruct',
    'GPT-5': 'gpt-5',
    'Claude-Sonnet-4': 'claude-sonnet-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 3:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /QvQ-72B-Preview/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('multipriv: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (!raw || isRefRow(raw) || /^(Open-Source VLMs|Commercial VLMs)$/i.test(raw)) continue;
      const vals = r.slice(1, 11).map(firstNum);
      if (vals.some((v) => v === undefined)) continue;
      const pcts = (vals as number[]).map((v) => round(v * 100, 1));
      rows.push({
        model: mapModel(raw),
        score: pcts[0],
        metrics: {
          en_direct: pcts[1],
          en_indirect: pcts[2],
          en_iea: pcts[3],
          en_mean: pcts[4],
          zh_direct: pcts[5],
          zh_indirect: pcts[6],
          zh_iea: pcts[7],
          zh_mean: pcts[8],
          bbox_iou: pcts[9],
        },
      });
    }
    if (rows.length !== 30) throw new Error(`multipriv: expected 30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
