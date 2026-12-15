import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1177.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2509.03867';

export default {
  benchmark: 'drivel-ology',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Drivel-ology (ACL Anthology 2025.emnlp-main.1177, Tables 1 and 5), licensed under CC BY 4.0.',
  headline:
    'Plain mean (%) of the four core percentage tasks (MCQA Easy, MCQA Hard, Detection Accuracy, and Tagging Weighted F1) under English prompts from Table 1 plus Qwen3-4B and Qwen3-14B from Table 5, alongside Narrative Writing BERTScore-recall (%) and GPT-4-as-a-judge (1 to 5 scale) stats. Undated gpt-4o-mini, deepseek-v3, and Qwen3-4B snapshots are guarded.',
  parts: {
    mcqa_easy: { name: 'MCQA Easy', unit: '%', better: 'higher' },
    mcqa_hard: { name: 'MCQA Hard', unit: '%', better: 'higher' },
    detect: { name: 'Detection Accuracy', unit: '%', better: 'higher' },
    tag: { name: 'Tagging Weighted F1', unit: '%', better: 'higher' },
  },
  stats: {
    narrative_bert: {
      name: 'Narrative BERTScore',
      unit: '%',
      better: 'higher',
      note: 'BERTScore-recall (%) on the narrative explanation writing task.',
    },
    narrative_gpt: {
      name: 'Narrative GPT-4 Judge',
      unit: 'score',
      better: 'higher',
      note: 'GPT-4-as-a-judge semantic quality rating on a 1 to 5 Likert scale.',
    },
  },
  aliases: {
    'claude-3.5-haiku': 'claude-3-5-haiku',
    'llama-3-8b-instruct': 'llama-3-8b',
    'llama-3.1-8b-instruct': 'llama-3-1-8b',
    'qwen2.5-7b-instruct': 'qwen2-5-7b',
    'qwen3-8b-instruct': 'qwen3-8b',
    'Qwen3-14B': 'qwen3-14b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(text, /Narrative\s+MCQA\s+Classification/i, /Table 1:\s*Main results/i, 2500);
    const rows: LeaderboardRow[] = [];

    for (const line of sec1.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(gpt-4o-mini|claude-3\.5-haiku|llama-3-8b-instruct|llama-3\.1-8b-instruct|qwen2\.5-7b-instruct|qwen3-8b-instruct|deepseek-v3)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const model = guardSnapshot(m[1]);
      const bert = Number(m[2]);
      const gpt = Number(m[3]);
      const easy = Number(m[4]);
      const hard = Number(m[5]);
      const detect = Number(m[6]);
      const tag = Number(m[7]);
      rows.push({
        model,
        score: round((easy + hard + detect + tag) / 4, 2),
        metrics: {
          mcqa_easy: easy,
          mcqa_hard: hard,
          detect,
          tag,
          narrative_bert: bert,
          narrative_gpt: gpt,
        },
      });
    }

    // Table 5: first 3 rows are English prompts (4B, 8B, 14B); next 3 are Mandarin (8B is already in Table 1)
    const sec5 = sliceBetween(
      text,
      /Prompt\s+Model Size[\s\S]{0,120}BERT\s+GPT\s+Easy\s+Hard\s+Detect\s+Tag/i,
      /Table 5:\s*Performance of Qwen3 models/i,
      2000,
    );
    const t5Rows: { size: string; vals: number[] }[] = [];
    for (const line of sec5.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:English\s+|Mandarin\s+)?(4B|8B|14B)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      t5Rows.push({ size: m[1], vals: m.slice(2, 8).map(Number) });
    }
    if (t5Rows.length !== 6) {
      throw new Error(`drivel-ology: expected 6 rows in Table 5, got ${t5Rows.length}`);
    }
    for (const { size, vals } of t5Rows.slice(0, 3)) {
      if (size === '8B') continue;
      const model = size === '4B' ? 'Qwen3-4B (snapshot unspecified)' : `Qwen3-${size}`;
      const [bert, gpt, easy, hard, detect, tag] = vals;
      rows.push({
        model,
        score: round((easy + hard + detect + tag) / 4, 2),
        metrics: {
          mcqa_easy: easy,
          mcqa_hard: hard,
          detect,
          tag,
          narrative_bert: bert,
          narrative_gpt: gpt,
        },
      });
    }

    if (rows.length !== 9) {
      throw new Error(`drivel-ology: expected 9 rows (7 Table 1 + 2 Table 5), got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
