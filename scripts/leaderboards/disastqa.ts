import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.03670';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints verified verbatim from Table 17 of arXiv:2601.03670.
const KNOWN: Record<string, string> = {
  'GPT-5.2': 'gpt-5-2',
  'Gemini-3 Pro': 'gemini-3-pro',
  'Qwen-3-8B': 'qwen3-8b',
  'Yi-6B-Chat': 'yi-6b-chat',
  'Llama-3-8B': 'llama-3-8b',
  'Qwen-3-4B': 'qwen3-4b',
  'Qwen-2.5-3B-Instr.': 'qwen2-5-3b',
  'Phi-2': 'phi-2',
  'Mistral-7B-Instr.': 'mistral-7b-instruct-v0-2',
  'Gemma-7B': 'gemma-7b',
  'Llama-3.2-3B-Instr.': 'llama-3-2-3b',
  'Llama-3.2-1B-Instr.': 'llama-3-2-1b',
  'Falcon-3-1B-Instr.': 'falcon3-1b-instruct',
  'Hunyuan-4B-Instr.': 'hunyuan-4b-instruct',
  'Qwen-3-0.6B': 'qwen3-0-6b',
};

function cleanModel(raw: string): string {
  if (KNOWN[raw]) return raw;
  // Table 17 maps "DeepSeek-v3-7B" in Table 2 to deepseek-ai/deepseek-llm-7b-chat.
  if (/^DeepSeek-v3-7B$/i.test(raw)) return 'deepseek-llm-7b-chat';
  if (/^Hunyuan-7B-Instr\.?$/i.test(raw)) return 'Hunyuan-7B-Instruct';
  if (/^AceMath-1\.5B-Instr\.?$/i.test(raw)) return 'AceMath-1.5B-Instruct';
  return guardSnapshot(raw);
}

export default {
  benchmark: 'disastqa',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from DisastQA (arXiv:2601.03670, Tables 2 and 17), licensed under CC BY 4.0.',
  headline:
    'DisastQA-MCQ Mix (noisy-retrieval) accuracy (%) from Table 2, scaled from proportions to percentages, with Base, Golden, and open-ended Keypoint Coverage in parts.',
  parts: {
    mcq_base: { name: 'MCQ Base (Closed-Book)', group: 'MCQ Accuracy' },
    mcq_golden: { name: 'MCQ Golden Evidence', group: 'MCQ Accuracy' },
    oe_cov_base: { name: 'OE Keypoint Coverage (Base)', group: 'Open-Ended Coverage' },
    oe_cov_mix: { name: 'OE Keypoint Coverage (Mix)', group: 'Open-Ended Coverage' },
    oe_cov_golden: { name: 'OE Keypoint Coverage (Golden)', group: 'Open-Ended Coverage' },
  },
  stats: {
    oe_rouge_l_mix: { name: 'OE ROUGE-L (Mix)', unit: 'score', better: 'higher' },
    oe_bleu4_mix: { name: 'OE BLEU-4 (Mix)', unit: 'score', better: 'higher' },
    oe_bertscore_mix: { name: 'OE BERTScore-F1 (Mix)', unit: 'score', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => /Yi-6B-Chat/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('disastqa: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      // r[1] is Params ("-", "8.19B"), so start reading numeric metrics at r[2].
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 15) continue;
      const [
        mcqBase,
        mcqMix,
        mcqGolden,
        ,
        rougeMix,
        ,
        ,
        bleuMix,
        ,
        ,
        bertMix,
        ,
        covBase,
        covMix,
        covGolden,
      ] = nums;
      const size = /^(\d+(?:\.\d+)?)B$/.exec(r[1] ?? '');
      rows.push({
        model: cleanModel(raw),
        score: round(mcqMix * 100, 2),
        ...(size ? { params: Number(size[1]) } : {}),
        metrics: {
          mcq_base: round(mcqBase * 100, 2),
          mcq_golden: round(mcqGolden * 100, 2),
          oe_cov_base: covBase,
          oe_cov_mix: covMix,
          oe_cov_golden: covGolden,
          oe_rouge_l_mix: rougeMix,
          oe_bleu4_mix: bleuMix,
          oe_bertscore_mix: bertMix,
        },
      });
    }
    if (rows.length !== 20) throw new Error(`disastqa: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
