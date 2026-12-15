import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.findings-eacl.31.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2301.10896';

export default {
  benchmark: 'crepe-causal',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CREPE (EACL 2023 Findings, Table 2), licensed under CC BY 4.0.',
  parts: {
    dev_f1: { name: 'Dev Macro F1', unit: '%', better: 'higher' },
  },
  headline:
    'Test-set Macro F1 (%) on CREPE event likelihood change prediction in Table 2 of the EACL 2023 Findings paper, converted from 0-to-1 proportions to percentages, with Dev Macro F1 in parts. Higher is better. Random/majority baselines and Human Dev are excluded. Exact OpenAI checkpoints follow the Table 2 caption, and undated ChatGPT is guarded.',
  aliases: {
    'T5-3B': 't5-3b',
    'T0-11B': 't0pp',
    'text-davinci-002': 'davinci-002',
    'text-davinci-003': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Naive\s+Large Language Models\s+Human/i, /Table 2:/i, 2000);
    let devNums: number[] = [];
    let testNums: number[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const mDev = line.match(/^\s*Dev\s+(.+)$/);
      if (mDev) devNums = (mDev[1].match(/\.\d+/g) ?? []).map((v) => round(Number(v) * 100, 1));
      const mTest = line.match(/^\s*Test\s+(.+)$/);
      if (mTest) testNums = (mTest[1].match(/\.\d+/g) ?? []).map((v) => round(Number(v) * 100, 1));
    }
    if (devNums.length < 10 || testNums.length < 10) {
      throw new Error(`crepe-causal: expected >=10 dev/test values, got ${devNums.length}/${testNums.length}`);
    }
    const models = [
      'T5-3B',
      'T0-11B',
      'text-curie-001',
      'text-curie-001 (StrategyQA)',
      'text-davinci-002',
      'text-davinci-003',
      'GPT-3.5-Turbo (snapshot unspecified)',
      'code-davinci-002 (Codex)',
    ];
    return models.map((model, idx) => ({
      model,
      score: testNums[idx + 2],
      metrics: { dev_f1: devNums[idx + 2] },
    }));
  },
} satisfies Leaderboard;
