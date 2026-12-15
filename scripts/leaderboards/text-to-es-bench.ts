import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.971.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.acl-long.971/';

function normalizeName(raw: string): string {
  const s = cleanCell(raw.replace(/\(Hui et al\.,\s*2024\)/i, ''));
  if (/^GPT4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^Claude3\.5[\s-]Sonnet$/i.test(s)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^DeepSeek[\s-]V3$/i.test(s)) return guardSnapshot('DeepSeek-V3');
  if (/^DeepSeek[\s-]R1$/i.test(s)) return guardSnapshot('DeepSeek-R1');
  return guardSnapshot(s);
}

export default {
  benchmark: 'text-to-es-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Text-to-ES Bench (ACL 2025, 2025.acl-long.971, Table 3 and Appendix Table A1), licensed under CC BY 4.0.',
  parts: {
    led_ex: { name: 'LED Execution Accuracy', group: 'LED', unit: '%' },
    birdes_ex: { name: 'BirdES Execution Accuracy', group: 'BirdES', unit: '%' },
    led_dslem: { name: 'LED DSL Exact Match', group: 'LED', unit: '%' },
    birdes_dslem: { name: 'BirdES DSL Exact Match', group: 'BirdES', unit: '%' },
    led_ves: { name: 'LED Valid Efficiency Score', group: 'LED', unit: '%' },
    birdes_ves: { name: 'BirdES Valid Efficiency Score', group: 'BirdES', unit: '%' },
    zero_shot_ex: { name: 'Zero-Shot Mean Execution Accuracy', group: 'Prompting', unit: '%' },
  },
  headline:
    'Mean one-shot Execution Accuracy (EX, %) averaged across the LED and BirdES datasets from Table 3 of the Text-to-ES Bench paper (ACL 2025), with per-dataset EX, DSL-EM, VES, and Appendix Table A1 zero-shot mean EX reported in parts. Undated GPT-4o, Claude 3.5 Sonnet, DeepSeek-V3, and DeepSeek-R1 checkpoints are guarded.',
  aliases: {
    'LLaMA3-8B-Instruct': 'llama-3-8b',
    'LLaMA3.1-8B-Instruct': 'llama-3-1-8b',
    'LLaMA2-7B-Chat': 'llama-2-chat-7b',
    'LLaMA2-13B-Chat': 'llama-2-chat-13b',
    'LLaMA2-70B-Chat': 'llama-2-chat-70b',
    'CodeLLaMA-34B-Instruct': 'codellama-34b-instruct',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-Coder-7B-Instruct': 'qwen2-5-coder-7b-instruct',
    'Qwen2.5-Coder-14B-Instruct': 'qwen2-5-coder-14b-instruct',
    'Qwen2.5-Coder-32B-Instruct': 'qwen2-5-coder-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(
      text,
      /DSL-EM\s+EX\s+VES\s+DSL-EM\s+EX\s+VES[\s\S]{0,120}Advanced Models/i,
      /Table 3:\s*DSLEM denotes/i,
      4500,
    );
    const secA1 = sliceBetween(
      text,
      /D\.1\s+zero-shot results[\s\S]{0,300}Advanced Models/i,
      /Table A1:\s*Performance of zero-shot/i,
      5000,
    );

    const zeroShotEx = new Map<string, number>();
    for (const line of secA1.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()+,]+?)\s+((?:\d+(?:\.\d+)?\s+){5}\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      if (/^(?:Models|Advanced Models|Code Models|Fine-tuning|LED)/i.test(m[1].trim())) continue;
      const model = normalizeName(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      zeroShotEx.set(model, round((nums[1] + nums[4]) / 2, 2));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s*\((one-shot|zero-shot)\)\s+((?:\d+(?:\.\d+)?\s+){5}\d+(?:\.\d+)?)\s*$/i,
      );
      if (!m) continue;
      if (/^Human/i.test(m[1].trim())) continue;
      if (m[2].toLowerCase() !== 'one-shot') continue;
      const model = normalizeName(m[1]);
      const [ledDslem, ledEx, ledVes, birdesDslem, birdesEx, birdesVes] = m[3].trim().split(/\s+/).map(Number);
      const metrics: Record<string, number> = {
        led_ex: ledEx,
        birdes_ex: birdesEx,
        led_dslem: ledDslem,
        birdes_dslem: birdesDslem,
        led_ves: ledVes,
        birdes_ves: birdesVes,
      };
      if (zeroShotEx.has(model)) metrics.zero_shot_ex = zeroShotEx.get(model)!;
      rows.push({
        model,
        score: round((ledEx + birdesEx) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 20) throw new Error(`text-to-es-bench: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
