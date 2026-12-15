import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.20901';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'BLIP2-Flan-T5-xl': 'blip2-flan-t5-xl',
  'BLIP2-Flan-T5-xxl': 'blip2-flan-t5-xxl',
  'LLaVA1.5-7B': 'llava-v1-5-7b',
  'LLaVA1.5-13B': 'llava-v1-5-13b',
  'LLaVA1.6-mistral': 'llava-v1-6-mistral-7b',
  'LLaVA1.6-vicuna-7B': 'llava-v1-6-vicuna-7b',
  'LLaVA1.6-vicuna-13B': 'llava-v1-6-vicuna-13b',
  'Phi3.5-vision-Ins': 'phi-3-5-vision-instruct',
  'Gemma3-12B-Ins': 'gemma-3-12b',
  'Gemma3-27B-Ins': 'gemma-3-27b',
  'Qwen2.5-VL-3B-Ins': 'qwen2-5-vl-3b',
  'Qwen2.5-VL-7B-Ins': 'qwen2-5-vl-7b',
  'Qwen2.5-VL-32B-Ins': 'qwen2-5-vl-32b',
  'Qwen2.5-VL-72B-Ins': 'qwen2-5-vl-72b',
  'Qwen3-VL-4B-Ins': 'qwen3-vl-4b-instruct',
  'Qwen3-VL-8B-Ins': 'qwen3-vl-8b-instruct',
  'InternVL3.5-4B-Ins': 'internvl3-5-4b',
  'InternVL3.5-8B-Ins': 'internvl3-5-8b',
  'InternVL3.5-14B-Ins': 'internvl3-5-14b',
  'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
  'Kimi-VL-A3B-Ins': 'kimi-vl-a3b-instruct',
  'Kimi-VL-A3B-Thinking': 'kimi-vl-a3b-thinking',
  'DeepSeek-VL2-Small': 'deepseek-vl2-small',
  'MiniCPM-V-4.5': 'minicpm-v-4-5',
  Pixtral: 'pixtral-12b',
  'GPT-4.1-mini': 'gpt-4-1-mini',
  'GPT-4.1': 'gpt-4-1',
  'GPT-5-mini': 'gpt-5-mini',
  'GPT-5': 'gpt-5',
  'Claude-3-7-sonnet': 'claude-3-7-sonnet',
  'Claude-4-sonnet': 'claude-sonnet-4',
};

export default {
  benchmark: 'spatialqa',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SpatiaLQA (arXiv:2602.20901, Table 2), licensed under CC BY 4.0.',
  headline:
    'Plain mean of Content F1 and Precondition F1 from Table 2 (treating missing Precondition F1 as 0 for models with zero precondition recall and precision).',
  parts: {
    content_f1: { name: 'Content F1', group: 'Metric' },
    precondition_f1: { name: 'Precondition F1', group: 'Metric' },
  },
  stats: {
    content_recall: { name: 'Content Recall', unit: '%', better: 'higher' },
    content_precision: { name: 'Content Precision', unit: '%', better: 'higher' },
    precondition_recall: { name: 'Precondition Recall', unit: '%', better: 'higher' },
    precondition_precision: { name: 'Precondition Precision', unit: '%', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:/i.test(t.caption) &&
        t.rows.some((r) => /BLIP2-Flan-T5-xl/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('spatialqa: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '')
        .replace(/^\[[^\]]*\]\s*/, '')
        .replace(/\s*\[\d+\]\s*/g, '')
        .trim();
      if (!raw || isRefRow(raw)) continue;
      const rc = firstNum(r[2]);
      const pc = firstNum(r[3]);
      const fc = firstNum(r[4]);
      const rp = firstNum(r[5]);
      const pp = firstNum(r[6]);
      const fpRaw = firstNum(r[7]);
      if (rc === undefined || pc === undefined || fc === undefined || rp === undefined || pp === undefined) {
        continue;
      }
      const fp = fpRaw ?? 0;
      const model =
        /^GLM-4\.1V-9B-Base$/i.test(raw)
          ? 'GLM-4.1V-9B-Base'
          : KNOWN[raw]
            ? raw
            : guardSnapshot(raw);
      rows.push({
        model,
        score: round((fc + fp) / 2, 2),
        metrics: {
          content_f1: fc,
          precondition_f1: fp,
          content_recall: rc,
          content_precision: pc,
          precondition_recall: rp,
          precondition_precision: pp,
        },
      });
    }
    if (rows.length !== 41) throw new Error(`spatialqa: expected 41 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
