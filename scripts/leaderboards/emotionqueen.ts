import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.128.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-acl.128/';

export default {
  benchmark: 'emotionqueen',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from EmotionQueen (ACL Anthology 2024.findings-acl.128, Table 5), licensed under CC BY 4.0.',
  parts: {
    passRate: { name: 'PASS Rate', group: 'Metrics', unit: '%', better: 'higher' },
    winRate: { name: 'WIN Rate', group: 'Metrics', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average empathy score (%) combining PASS and WIN rates across all four EmotionQueen tasks in Table 5 of the EmotionQueen paper (ACL Anthology 2024.findings-acl.128), with PASS and WIN rates in parts. Higher is better. Undated GPT-4 and GPT-3.5 are guarded.',
  aliases: {
    Claude2: 'claude-2',
    'Falcon-180B': 'falcon-180b',
    'Falcon-7B': 'falcon-7b',
    'BLOOM-176B': 'bloom-176b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /\(Total\)\s+PASS\s+WIN\s+Average\s+Rank/i,
      /Table 5:\s*The overall performance of different LLMs/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const line of sec.split(/\r?\n/)) {
      // Right-hand side of two-column layout holds Table 5 (Total)
      const right = line.length > 75 ? line.slice(68) : line;
      const m = right.match(
        /^\s*(LLaMA2-70B|Claude2|BLOOM-176B|Vicuna-33B|GPT4|Falcon-180B|Vicuna-7B|GPT3\.5|LLaMA2-7B|Falcon-7B|Bloom-7B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+\d+\s*$/,
      );
      if (!m) continue;
      let raw = cleanCell(m[1]);
      if (/^GPT4$/i.test(raw)) raw = 'GPT-4';
      else if (/^GPT3\.5$/i.test(raw)) raw = 'GPT-3.5-Turbo';
      else if (/^LLaMA2-70B$/i.test(raw)) raw = 'Llama-2-70B (variant unspecified)';
      else if (/^LLaMA2-7B$/i.test(raw)) raw = 'Llama-2-7B (variant unspecified)';
      const model = guardSnapshot(raw);
      if (seen.has(model)) continue;
      seen.add(model);
      const [passRate, winRate, avg] = m.slice(2, 5).map(Number);
      rows.push({
        model,
        score: avg,
        metrics: { passRate, winRate },
      });
    }
    if (rows.length !== 11) throw new Error(`emotionqueen: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
