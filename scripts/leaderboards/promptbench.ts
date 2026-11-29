// PromptBench: Towards Evaluating the Robustness of Large Language Models on Adversarial Prompts.
// Reads the official Adversarial Robustness leaderboard Markdown from llm-eval/llm-eval.github.io.
// Each cell reports Performance Drop Rate (PDR) mean ± std across adversarial prompt attacks; lower is better.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/llm-eval/llm-eval.github.io/master/docs/pages/leaderboard/advprompt.md';

function parseMeanStd(cell: string): { mean?: number; std?: number } {
  const m = cell.trim().match(/^(-?\d+(?:\.\d+)?)\s*(?:±\s*(\d+(?:\.\d+)?))?$/);
  if (!m) return {};
  return {
    mean: Number(m[1]),
    std: m[2] !== undefined ? Number(m[2]) : undefined,
  };
}

const board: Leaderboard = {
  benchmark: 'promptbench',
  url: 'https://llm-eval.github.io/pages/leaderboard/advprompt.html',
  feed: FEED,
  aliases: {
    'Llama2-13b-chat': 'llama-2-13b',
  },
  terms: 'The Microsoft Research Asia PromptBench authors publish this leaderboard at https://llm-eval.github.io/.',
  headline: 'Average Performance Drop Rate (PDR) under adversarial prompt attacks across 13 benchmarks (lower is better).',
  parts: {
    sst2: { name: 'SST-2', group: 'Dataset', unit: 'score', better: 'lower' },
    cola: { name: 'CoLA', group: 'Dataset', unit: 'score', better: 'lower' },
    qqp: { name: 'QQP', group: 'Dataset', unit: 'score', better: 'lower' },
    mrpc: { name: 'MRPC', group: 'Dataset', unit: 'score', better: 'lower' },
    mnli: { name: 'MNLI', group: 'Dataset', unit: 'score', better: 'lower' },
    qnli: { name: 'QNLI', group: 'Dataset', unit: 'score', better: 'lower' },
    rte: { name: 'RTE', group: 'Dataset', unit: 'score', better: 'lower' },
    wnli: { name: 'WNLI', group: 'Dataset', unit: 'score', better: 'lower' },
    mmlu: { name: 'MMLU', group: 'Dataset', unit: 'score', better: 'lower' },
    squadV2: { name: 'SQuAD v2', group: 'Dataset', unit: 'score', better: 'lower' },
    iwslt: { name: 'IWSLT', group: 'Dataset', unit: 'score', better: 'lower' },
    unMulti: { name: 'UN Multi', group: 'Dataset', unit: 'score', better: 'lower' },
    math: { name: 'Math', group: 'Dataset', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*Model\s*\|\s*SST-2\s*\|/i.test(l));
    if (start === -1) throw new Error('PromptBench LLM results table missing');
    const keys = [
      'sst2', 'cola', 'qqp', 'mrpc', 'mnli', 'qnli', 'rte', 'wnli',
      'mmlu', 'squadV2', 'iwslt', 'unMulti', 'math',
    ] as const;
    const rows: LeaderboardRow[] = [];
    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 15) continue;
      const avg = parseMeanStd(cells[14]);
      if (avg.mean === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = parseMeanStd(cells[1 + idx]).mean;
        if (v !== undefined) metrics[k] = v;
      });
      if (avg.std !== undefined) metrics.std = avg.std;
      rows.push({ model: cells[0], score: avg.mean, metrics });
    }
    if (rows.length < 5) throw new Error(`PromptBench expected at least 5 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
