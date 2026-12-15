import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.1576/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.1576.pdf';

const MODELS = [
  'GPT-5.4',
  'GPT-5.4 mini',
  'GPT-5.4 nano',
  'Claude Opus 4.7',
  'Claude Sonnet 4.5',
  'Claude Haiku 4.5',
  'Gemini 3.1 Pro',
  'Gemini 3 Flash',
  'Gemini 3.1 Flash-Lite',
] as const;

const board: Leaderboard = {
  benchmark: 'shopping-reasoning-bench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 3 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  parts: {
    singleTurn: { name: 'Single-turn', group: 'Turn type', note: 'Weighted rubric pass rate (%) on 232 single-turn missions (Table 3).' },
    multiTurn: { name: 'Multi-turn', group: 'Turn type', note: 'Weighted rubric pass rate (%) on 293 multi-turn missions (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Sec = sliceBetween(text, /Table\s+3:\s+Main results on ShoppingReasoningBench/i, /5\s+Results/i, 4000);

    const rows: LeaderboardRow[] = [];
    for (const line of t3Sec.split(/\r?\n/)) {
      const left = line.slice(0, 75);
      for (const name of MODELS) {
        const re = new RegExp(`(?:^|\\s)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+(\\d+\\.\\d+)\\s+(\\d+\\.\\d+)\\s+(\\d+\\.\\d+)\\s*$`);
        const m = left.match(re);
        if (m) {
          rows.push({
            model: name,
            score: Number(m[3]),
            metrics: {
              singleTurn: Number(m[1]),
              multiTurn: Number(m[2]),
            },
          });
          break;
        }
      }
    }

    if (rows.length !== 9) {
      throw new Error(`shopping-reasoning-bench: expected 9 models in Table 3, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
