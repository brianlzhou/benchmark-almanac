import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.458.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.06458';

export default {
  benchmark: 'realinstruct',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from RealInstruct (EMNLP 2024 Findings, Table 5), licensed under CC BY 4.0.',
  stats: {
    constraint_acc: {
      name: 'Constraint-level Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Share of individual user constraints satisfied across RealInstruct queries.',
    },
  },
  headline:
    'Instruction-level accuracy (%) on RealInstruct in Table 5 of the EMNLP 2024 Findings paper, with constraint-level accuracy in stats. Higher is better. Section 4.1.1 specifies GPT-4 as gpt-4-0314, GPT-3.5 as gpt-3.5-turbo-0125, and Mistral 7B v0.2 as Mistral 7B Instruct v0.2.',
  aliases: {
    'gpt-4-0314': 'gpt-4-mar-2023',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'Zephyr-7B-Beta': 'zephyr-7b-beta',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Instruction-level\s+Constraint-level/i, /Table 5:/i, 2000);
    const leftCol = sec
      .split(/\r?\n/)
      .map((l) => l.slice(0, 68))
      .join('\n');
    const parsed = parsePdfRows(leftCol, { minNums: 2, maxNums: 2 });

    const mapModel = (raw: string): string => {
      if (/^GPT-4$/i.test(raw)) return 'gpt-4-0314';
      if (/^GPT-3\.5$/i.test(raw)) return 'gpt-3.5-turbo-0125';
      if (/^Mistral 7B v0\.2$/i.test(raw)) return 'Mistral-7B-Instruct-v0.2';
      if (/^Zephyr 7B/i.test(raw)) return 'Zephyr-7B-Beta';
      if (/^Vicuna 7B v1\.3$/i.test(raw)) return 'Vicuna-7B-v1.3';
      return raw;
    };

    const rows: LeaderboardRow[] = parsed.map((r) => ({
      model: mapModel(r.label),
      score: r.nums[0],
      metrics: { constraint_acc: r.nums[1] },
    }));
    if (rows.length !== 5) throw new Error(`realinstruct: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
