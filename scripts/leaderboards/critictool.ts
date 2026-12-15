import { cleanCell, guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1355.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.13977';

export default {
  benchmark: 'critictool',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CRITICTOOL (ACL Anthology 2025.emnlp-main.1355, Table 2), licensed under CC BY 4.0.',
  parts: {
    reflect_detect: { name: 'Reflect (Detect)', group: 'Internal Errors', unit: '%', better: 'higher' },
    reflect_category: { name: 'Reflect (Category)', group: 'Internal Errors', unit: '%', better: 'higher' },
    correct_tool: { name: 'Correct (Tool)', group: 'Internal Errors', unit: '%', better: 'higher' },
    correct_args: { name: 'Correct (Args)', group: 'Internal Errors', unit: '%', better: 'higher' },
    retry: { name: 'Retry', group: 'External Errors', unit: '%', better: 'higher' },
    skip_break: { name: 'Skip/Finish (Break)', group: 'External Errors', unit: '%', better: 'higher' },
    skip_tool: { name: 'Skip/Finish (Tool)', group: 'External Errors', unit: '%', better: 'higher' },
    skip_args: { name: 'Skip/Finish (Args)', group: 'External Errors', unit: '%', better: 'higher' },
  },
  headline:
    'Weighted overall self-critique score (%) across internal model-driven and external environment error scenarios in Table 2 of the CRITICTOOL paper (ACL Anthology 2025.emnlp-main.1355). Exact proprietary checkpoints follow Footnote 3 (gpt-4o-2024-08-06, gpt-3.5-turbo-16k, claude-3-5-sonnet-20241022).',
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gpt-3.5-turbo-16k': 'gpt-3-5-turbo-16k',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'LLaMA3-8B': 'llama-3-8b',
    'LLaMA3.1-8B': 'llama-3-1-8b',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'GLM4-9B-chat': 'glm-4-9b-chat',
    'Ministral-8B': 'ministral-8b',
    'LLaMA3-70B': 'llama-3-70b',
    'LLaMA3.1-70B': 'llama-3-1-70b',
    'Qwen2.5-72B': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 2:\s*Main Results of/i,
      /ak\s*\.\s*Then,\s*cpred/i,
      5000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 9,
      maxNums: 9,
      skipRe: /^(?:Models|Detect|Closed-Source|Open-Source|Tool-Use-Finetuned|Internal)/i,
    });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [detect, category, cTool, cArgs, retry, sBreak, sTool, sArgs, overall] = r.nums;
      let model = cleanCell(r.label).replace(/\s*-\s*/g, '-');
      if (/^Claude3\.5$/i.test(model)) model = 'claude-3-5-sonnet-20241022';
      else if (/^GPT-3\.5$/i.test(model)) model = 'gpt-3.5-turbo-16k';
      else if (/^GPT-4o$/i.test(model)) model = 'gpt-4o-2024-08-06';
      return {
        model: guardSnapshot(model),
        score: overall,
        metrics: {
          reflect_detect: detect,
          reflect_category: category,
          correct_tool: cTool,
          correct_args: cArgs,
          retry,
          skip_break: sBreak,
          skip_tool: sTool,
          skip_args: sArgs,
        },
      };
    });
    if (rows.length !== 14) throw new Error(`critictool: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
