// HumanEval-COBOL evaluates LLM COBOL code generation and COBOL-to-Python translation on HumanEval problems.
// Reads Table 12 from the Cohere Command A arXiv PDF, reporting unweighted mean 1-shot pass@1 (%) across COBOL HumanEval and COBOL-to-Python.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/2504.00698';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'humaneval-cobol-cohere',
  url: 'https://arxiv.org/abs/2504.00698',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of 1-shot pass@1 (%) on COBOL HumanEval (HE) and COBOL-to-Python translation from Table 12 of the Command A paper.',
  parts: {
    cobolHe: 'COBOL HumanEval',
    cobolToPython: 'COBOL to Python',
  },
  aliases: {
    'Command A': 'cohere-command-a',
    'Command R7B': 'command-r7b-12-2024',
    'Command R Refresh': 'c4ai-command-r-08-2024',
    'Llama 3.3 70B Instruct': 'llama-3-3-70b-instruct',
    'Qwen 2.5 72B Instruct': 'qwen2-5-72b',
    'Llama 3.1 405B Instruct': 'llama-3-1-405b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const txt = await pdfText(FEED);
    const anchor = txt.indexOf('Table 12: Code Understanding Benchmarks');
    if (anchor < 0) throw new Error('Command A Table 12 missing');
    const block = txt.slice(Math.max(0, anchor - 2000), anchor);
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 .+\-]+?)\s+([\d.]+(?:\s*\/\s*[\d.]+)?)\s+([\d.]+)\s+([\d.]+(?:\s*\/\s*[\d.]+)?)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/);
      if (!m) continue;
      const rawModel = m[1].trim();
      const model = /^Mistral Large 2$/i.test(rawModel) ? 'Mistral Large 2 (snapshot unspecified)' : rawModel;
      const cobolHe = num(m[7]);
      const cobolToPython = num(m[8]);
      if (!model || cobolHe === undefined || cobolToPython === undefined) continue;
      rows.push({
        model,
        score: r2((cobolHe + cobolToPython) / 2),
        metrics: { cobolHe, cobolToPython },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
