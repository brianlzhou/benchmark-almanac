import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.acl-long.828.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.acl-long.828/';

const MODELS = ['FLAN-T5-Large', 'GPT-3.5-Turbo', 'T5-SFT', 'TempT5'] as const;

export default {
  benchmark: 'tempreason',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TempReason (ACL Anthology 2023.acl-long.828, Table 4), licensed under CC BY 4.0.',
  parts: {
    l1CbqaF1: { name: 'L1 Time-Time CBQA F1', group: 'L1', unit: '%', better: 'higher' },
    l2ReasonF1: { name: 'L2 Time-Event ReasonQA F1', group: 'L2', unit: '%', better: 'higher' },
    l2ObqaF1: { name: 'L2 Time-Event OBQA F1', group: 'L2', unit: '%', better: 'higher' },
    l3ReasonF1: { name: 'L3 Event-Event ReasonQA F1', group: 'L3', unit: '%', better: 'higher' },
    l3ObqaF1: { name: 'L3 Event-Event OBQA F1', group: 'L3', unit: '%', better: 'higher' },
  },
  headline:
    'Mean F1 score (%) averaged across all seven TempReason temporal understanding evaluation settings (L1 CBQA, L2 CBQA/ReasonQA/OBQA, and L3 CBQA/ReasonQA/OBQA) in Table 4 of the TempReason paper (ACL Anthology 2023.acl-long.828), with key setting breakdowns in parts. Higher is better. Task-specific T5-SFT and TempT5 remain separate, and undated ChatGPT is guarded.',
  aliases: {
    'FLAN-T5-Large': 'flan-t5-large',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /FLAN-T5-L\s+ChatGPT\s+T5-SFT\s+TempT5/i, /Table 4:\s*Experimental results/i, 2000);
    const f1s: number[][] = MODELS.map(() => []);
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /\b(?:CBQA|ReasonQA|OBQA)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/,
      );
      if (!m) continue;
      // Pairs of (EM, F1) for each of the 4 models
      f1s[0].push(Number(m[2]));
      f1s[1].push(Number(m[4]));
      f1s[2].push(Number(m[6]));
      f1s[3].push(Number(m[8]));
    }
    if (f1s[0].length !== 7) throw new Error(`tempreason: expected 7 setting rows, got ${f1s[0].length}`);
    return MODELS.map((raw, i) => ({
      model: guardSnapshot(raw),
      score: round(f1s[i].reduce((a, b) => a + b, 0) / 7, 2),
      metrics: {
        l1CbqaF1: f1s[i][0],
        l2ReasonF1: f1s[i][2],
        l2ObqaF1: f1s[i][3],
        l3ReasonF1: f1s[i][5],
        l3ObqaF1: f1s[i][6],
      },
    }));
  },
} satisfies Leaderboard;
