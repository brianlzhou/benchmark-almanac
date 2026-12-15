import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1222.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.1222/';

export default {
  benchmark: 'clte',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CLTE (ACL Anthology 2025.emnlp-main.1222, Table 2), licensed under CC BY 4.0.',
  headline:
    'Overall average score (%) across Basic Knowledge Evaluation (BKE), International Teacher Examination (ITE), and Teaching Practice Evaluation (TPE) from Table 2 of the CLTE paper (converted from 0 to 1 fractions to percentages). Qwen3-8B is split into non-thinking and thinking settings, and undated multi-snapshot API models are guarded.',
  parts: {
    bke: { name: 'Basic Knowledge Evaluation', unit: '%', better: 'higher' },
    ite: { name: 'International Teacher Examination', unit: '%', better: 'higher' },
    tpe: { name: 'Teaching Practice Evaluation', unit: '%', better: 'higher' },
  },
  aliases: {
    'Yi-1.5-9B-Chat': 'yi-1-5-9b-chat',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'InternLM3-8B-Instruct': 'internlm3-8b',
    'ChatGLM4-9B-Chat': 'glm-4-9b-chat',
    'Claude-3.5-Haiku': 'claude-3-5-haiku',
    'Qwen3-8B': 'qwen3-8b',
    'o1-mini': 'o1-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model Type\s+Model\s+BKE\s+ITE\s+TPE\s+AVG/i, /Table 2:\s*Main results/i, 3500);
    const rows: LeaderboardRow[] = [];
    let qwen3Count = 0;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Chat|Think)\s+)?([A-Za-z0-9][A-Za-z0-9._-]{2,35})\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\s*$/,
      );
      if (!m) continue;
      const rawModel = m[1].trim();
      const bke = round(Number(m[2]) * 100, 1);
      const ite = round(Number(m[3]) * 100, 1);
      const tpe = round(Number(m[4]) * 100, 1);
      const avg = round(Number(m[5]) * 100, 1);
      const model = guardSnapshot(rawModel);
      const row: LeaderboardRow = {
        model,
        score: avg,
        metrics: { bke, ite, tpe },
      };
      if (rawModel === 'Qwen3-8B') {
        qwen3Count += 1;
        row.setting = qwen3Count === 1 ? 'non-thinking' : 'thinking';
      }
      rows.push(row);
    }

    if (rows.length !== 14) {
      throw new Error(`clte: expected 14 rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
