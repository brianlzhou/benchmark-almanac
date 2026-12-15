// Dynaboard NLI evaluates natural language inference models by Dynascore, combining accuracy, throughput, memory, fairness, and robustness.
// Reads the NLI section of Table 2 from the official Dynaboard paper PDF, excluding the Majority Baseline row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://dynabench.org/dynaboard.pdf';

const board: Leaderboard = {
  benchmark: 'dynaboard-nli',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: 'Public paper hosted by Dynabench at https://dynabench.org/dynaboard.pdf.',
  stats: {
    f1: { name: 'Performance (F1)', unit: '%', better: 'higher' },
    throughput: { name: 'Throughput', unit: 'score', better: 'higher', note: 'Examples processed per second.' },
    memory: { name: 'Memory used', unit: 'gb', better: 'lower' },
    fairness: { name: 'Fairness', unit: '%', better: 'higher' },
    robustness: { name: 'Robustness', unit: '%', better: 'higher' },
    avgZScore: { name: 'Average z-score', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 2: Non-dynamic leaderboards for the Dynabench tasks')[1]?.split('ELECTRA-large')[0];
    if (!block?.includes('Dynascore') || !block.includes('DeBERTa')) {
      throw new Error('Dynaboard NLI Table 2 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:NLI\s+)?(DeBERTa|RoBERTa|ALBERT|T5|BERT|FastText)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(-?\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      rows.push({
        model: m[1],
        score: Number(m[7]),
        metrics: {
          f1: Number(m[2]),
          throughput: Number(m[3]),
          memory: Number(m[4]),
          fairness: Number(m[5]),
          robustness: Number(m[6]),
          avgZScore: Number(m[8]),
        },
      });
      if (m[1] === 'FastText') break;
    }
    return checked(rows, 6);
  },
};

export default board;
