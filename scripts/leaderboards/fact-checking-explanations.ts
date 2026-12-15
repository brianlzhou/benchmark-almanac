import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.tacl-1.71.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2308.15202';

export default {
  benchmark: 'fact-checking-explanations',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Fact-Checking Explanations Benchmark (TACL 2023, Table 7), licensed under CC BY 4.0.',
  parts: {
    lpp_r1: { name: 'Liar++ ROUGE-1', group: 'Liar++', unit: 'score', better: 'higher' },
    lpp_r2: { name: 'Liar++ ROUGE-2', group: 'Liar++', unit: 'score', better: 'higher' },
    lpp_rl: { name: 'Liar++ ROUGE-L', group: 'Liar++', unit: 'score', better: 'higher' },
    ff_r1: { name: 'FullFact ROUGE-1', group: 'FullFact', unit: 'score', better: 'higher' },
    ff_r2: { name: 'FullFact ROUGE-2', group: 'FullFact', unit: 'score', better: 'higher' },
    ff_rl: { name: 'FullFact ROUGE-L', group: 'FullFact', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean of ROUGE-1 F1 scores (0 to 1 scale) across the Liar++ (L++) and FullFact (FF) verdict-generation datasets under the SBERT-top beam-search pipeline in Table 7 of the TACL 2023 paper, with per-dataset ROUGE-1/2/L in parts. Higher is better. Off-the-shelf unsupervised runs are reported separately from task-fine-tuned claim+article (+SFT) checkpoints. Section 4 specifies T5 as T5-large.',
  aliases: {
    'T5-Large': 't5-large',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Configuration\s+R1\s+R2\s+RL/i, /Table 7:/i, 3500);
    const leftLines = sec.split(/\r?\n/).map((l) => l.slice(0, 48));

    const triples: { cfg: string; r1: number; r2: number; rl: number }[] = [];
    for (const line of leftLines) {
      const m = line.match(/(unsup\.|cl\+art\.|art\.)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      triples.push({ cfg: m[1], r1: Number(m[2]), r2: Number(m[3]), rl: Number(m[4]) });
    }
    if (triples.length !== 24) {
      throw new Error(`fact-checking-explanations: expected 24 config rows (2 datasets x 4 models x 3 configs), got ${triples.length}`);
    }

    const models = ['T5-Large', 'PEGASUS-XSum', 'DistilBART-CNN-12-6', 'PEGASUS-CNN/DM'];
    const rows: LeaderboardRow[] = [];
    models.forEach((model, i) => {
      const lppUnsup = triples[i * 3];
      const lppCl = triples[i * 3 + 2];
      const ffUnsup = triples[12 + i * 3];
      const ffCl = triples[12 + i * 3 + 2];
      if (lppUnsup.cfg !== 'unsup.' || lppCl.cfg !== 'cl+art.' || ffUnsup.cfg !== 'unsup.' || ffCl.cfg !== 'cl+art.') {
        throw new Error(`fact-checking-explanations: unexpected config order for ${model}`);
      }
      rows.push({
        model,
        score: round((lppUnsup.r1 + ffUnsup.r1) / 2, 4),
        metrics: {
          lpp_r1: lppUnsup.r1,
          lpp_r2: lppUnsup.r2,
          lpp_rl: lppUnsup.rl,
          ff_r1: ffUnsup.r1,
          ff_r2: ffUnsup.r2,
          ff_rl: ffUnsup.rl,
        },
      });
      rows.push({
        model: `${model}+SFT`,
        score: round((lppCl.r1 + ffCl.r1) / 2, 4),
        metrics: {
          lpp_r1: lppCl.r1,
          lpp_r2: lppCl.r2,
          lpp_rl: lppCl.rl,
          ff_r1: ffCl.r1,
          ff_r2: ffCl.r2,
          ff_rl: ffCl.rl,
        },
      });
    });
    return rows;
  },
} satisfies Leaderboard;
