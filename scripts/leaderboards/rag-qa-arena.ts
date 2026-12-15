import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.249.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.emnlp-main.249/';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/\s+#\d+$/, '')
    .replace(/\*$/, '')
    .replace(/\bM\s+IXTRAL\b/i, 'Mixtral')
    .replace(/\bL\s+LAMA\b/i, 'Llama')
    .replace(/\bC\s+OMMAND\b/i, 'Command')
    .replace(/\bQ\s+WEN\b/i, 'Qwen')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+O\b/i, 'o')
    .replace(/\s+X\s+/gi, 'x')
    .replace(/\s+B\b/gi, 'B')
    .replace(/\s+/g, ' ')
    .trim();

  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^GPT-4-TURBO$/i.test(s)) return 'GPT-4-Turbo (2024-04-09)';
  if (/^GPT-4-0125-PREVIEW$/i.test(s)) return 'gpt-4-0125-preview';
  if (/^Mixtral-8x22B$/i.test(s)) return 'Mixtral-8x22B-Instruct';
  if (/^Mixtral-8x7B$/i.test(s)) return 'Mixtral-8x7B-Instruct';
  if (/^Llama-3-70B$/i.test(s)) return 'Llama-3-70B-Instruct';
  if (/^Llama-3-8B$/i.test(s)) return 'Llama-3-8B-Instruct';
  if (/^Command R\+$/i.test(s)) return guardSnapshot('Command R+');
  if (/^Command R$/i.test(s)) return guardSnapshot('Command R');
  if (/^Qwen1\.5-110B-CHAT$/i.test(s)) return 'Qwen1.5-110B-Chat';
  if (/^Qwen1\.5-32B-CHAT$/i.test(s)) return 'Qwen1.5-32B-Chat';
  return guardSnapshot(s);
}

export default {
  benchmark: 'rag-qa-arena',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from RAG-QA Arena (ACL Anthology 2024.emnlp-main.249, Tables 3 and 5), licensed under CC BY 4.0.',
  parts: {
    bioasq: { name: 'BioASQ', group: 'Domain', unit: '%', better: 'higher' },
    fiqa: { name: 'FiQA', group: 'Domain', unit: '%', better: 'higher' },
    lifestyle: { name: 'Lifestyle', group: 'Domain', unit: '%', better: 'higher' },
    recreation: { name: 'Recreation', group: 'Domain', unit: '%', better: 'higher' },
    technology: { name: 'Technology', group: 'Domain', unit: '%', better: 'higher' },
    science: { name: 'Science', group: 'Domain', unit: '%', better: 'higher' },
    writing: { name: 'Writing', group: 'Domain', unit: '%', better: 'higher' },
  },
  stats: {
    winRate: { name: 'Overall Win Rate', unit: '%', better: 'higher' },
    elo: { name: 'Arena Elo Rating', unit: 'elo', better: 'higher' },
  },
  headline:
    'Overall Win+Tie rate (%) against LFRQA human reference answers using top-5 ColBERT-v2 passages in Table 3 of the RAG-QA Arena paper (EMNLP 2024), with per-domain Win+Tie rates in parts and overall Win rate plus Table 5 Column C Elo ratings in stats. Higher is better. Section 5 specifies GPT-4-Turbo (2024-04-09), GPT-4-0125-preview, Mixtral Instruct, Llama-3 Instruct, and Qwen1.5 Chat models, while undated GPT-4o, Command R+, and Command R are guarded. GPT-4o uses the non-CoT prompt noted in Table 3.',
  aliases: {
    'GPT-4-Turbo (2024-04-09)': 'gpt-4-turbo-apr-2024',
    'gpt-4-0125-preview': 'gpt-4-turbo-jan-2024',
    'Mixtral-8x22B-Instruct': 'mixtral-8x22b',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'Qwen1.5-110B-Chat': 'qwen1-5-110b',
    'Qwen1.5-32B-Chat': 'qwen1-5-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3 = sliceBetween(text, /Compared\s+Models\s+W\s+W\+T/i, /Table 3:\s*Evaluation results/i, 4000);
    const t5 = sliceBetween(text, /R\s*AG\s*-\s*QA\s+A\s*RENA\s+Ranking/i, /Table 5:\s*Elo rating/i, 4000);

    const eloMap = new Map<string, number>();
    const eloRe = /^\s*(.+?)\s+(\d{3,4})\s+[+-]\d+\/[+-]\d+\s+[\d.]+K\s+(\d{3,4})\s+[+-]\d+\/[+-]\d+\s+[\d.]+K\s+(\d{3,4})\s+[+-]\d+\/[+-]\d+\s+[\d.]+K\s*$/;
    for (const line of t5.split(/\r?\n/)) {
      const m = line.match(eloRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^L\s*FRQA$/i.test(raw)) continue;
      eloMap.set(normalizeModel(raw), Number(m[4]));
    }

    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*(.+?#\d+)\s+((?:\d+\.\d+\s+){15}\d+\.\d+)\s*$/;
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = normalizeModel(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16) continue;
      const elo = eloMap.get(model);
      rows.push({
        model,
        score: nums[1],
        metrics: {
          winRate: nums[0],
          bioasq: nums[3],
          fiqa: nums[5],
          lifestyle: nums[7],
          recreation: nums[9],
          technology: nums[11],
          science: nums[13],
          writing: nums[15],
          ...(elo !== undefined ? { elo } : {}),
        },
      });
    }

    if (rows.length !== 11) {
      throw new Error(`rag-qa-arena: expected 11 models in Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
