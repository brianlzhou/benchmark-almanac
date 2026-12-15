// CHAMP Table 2 and the CHAMP rows of JETTS v2, Tables 3–5, 9 and 10.
// Only final-answer accuracy on all 270 problems. The four-model CHAMP Table 3 uses a 25% sample.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml, paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { reviewedTable } from '../lib/boards/doi-source-table.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = 'https://arxiv.org/html/2401.06961';
const jetts = 'https://arxiv.org/pdf/2504.15253';
const jettsSha = '881cb345f090b20cc0277a6cb80179c63cbcb498961595864d653852847bb496';
const concepts = [
  ['none', 'No concept'], ['direct', 'Direct concept'], ['root', 'Root concept'],
  ['name', 'Concept name'], ['example', 'Example'], ['problem', 'Related problem'],
  ['misleading', 'Misleading concept'],
] as const;

const accuracy = (name: string) => ({ name, unit: '%' as const, better: 'higher' as const });
const stats: NonNullable<Leaderboard['stats']> = {
  fewShot: accuracy('Five-shot accuracy'),
  third: accuracy('Given the first third of the solution'),
  twoThirds: accuracy('Given the first two thirds of the solution'),
  last: accuracy('Last response before final selection in JETTS refinement'),
};
for (const [key, label] of concepts) {
  stats[key + 'NoHints'] = accuracy(label + ', without hints');
  stats[key + 'Hints'] = accuracy(label + ', with hints');
}

function pct(cell: string): number {
  // The publisher pads single-digit percentages with an invisible zero.
  const s = cell.replace(/^0 (?=\d\.)/, '');
  if (!/^\d{1,2}\.\d$/.test(s)) throw new Error('Invalid CHAMP percentage');
  return Number(s);
}

async function authorRows(): Promise<LeaderboardRow[]> {
  const html = await paperHtml(feed);
  if (!html.includes('arXiv:2401.06961v2') || !html.includes('License: CC BY 4.0') ||
      !html.includes('270 problems span five categories') || !html.includes('temperature to 0 for all experiments') ||
      !html.includes('GPT-4 as an automatic grader') || !html.includes('id="S4.T2"')) {
    throw new Error('Check CHAMP version or evaluation protocol');
  }
  const table = reviewedTable(flatInlinePaperTables(html), '9f4e7adbb7f8d2a9f193');
  const out: LeaderboardRow[] = [];
  // The first row of each pair carries the public name, the second the exact checkpoint.
  for (let i = 2; i < 22; i += 2) {
    const plain = table[i], hints = table[i + 1];
    if (plain[5] !== 'w/o H' || hints[5] !== 'w/ H') throw new Error('CHAMP hint rows changed');
    const metrics: Record<string, number> = {
      fewShot: pct(plain[2]), third: pct(plain[3]), twoThirds: pct(plain[4]),
    };
    concepts.forEach(([key], c) => {
      metrics[key + 'NoHints'] = pct(plain[c + 6]);
      metrics[key + 'Hints'] = pct(hints[c + 6]);
    });
    out.push({
      model: hints[0], score: pct(plain[1]), metrics,
      setting: 'CHAMP, zero-shot, temperature 0, GPT-4 grading',
      submitter: 'Mao, Kim and Zhou', link: feed + '#S4.T2',
    });
  }
  return out;
}

// The CHAMP row blocks in the PDF are interleaved with rotating labels and merged cells.
// Preserve printed percentages. The exact PDF digest gates these rows. Table 2 identifies the generators.
interface Experiment {
  model: string;
  greedy: number;
  pairwise: number[];
  likert: number[];
  additive: number[];
  reward: number[];
  beam: number[];
  lookahead: number[];
  refined?: number[];
  last?: number[];
}
const experiments: Experiment[] = [
  {
    model: 'Llama-3.1-8B-Instruct', greedy: 29.26,
    pairwise: [30.74, 30.37, 30.74, 31.11, 34.07, 31.11, 34.07, 32.96, 33.33, 30.37],
    likert: [27.13, 24.92, 28.41, 30.22, 29.74, 31.57, 30.94],
    additive: [29.77, 27.78, 28.74, 32.05, 31.61, 31.18, 30.70],
    reward: [31.85, 30.00, 30.74],
    beam: [30.37, 35.93, 30.37, 34.07, 28.52, 35.93, 28.89, 33.86, 38.52, 33.70, 39.63],
    lookahead: [27.78, 37.41, 36.30, 34.81, 28.15, 36.67, 31.11, 43.33, 38.89, 35.19, 44.81],
    refined: [29.63, 27.78, 27.39, 29.26, 26.67, 36.30],
    last: [30.00, 27.41, 27.41, 28.89, 26.67, 35.93],
  },
  {
    model: 'Llama-3.1-70B-Instruct', greedy: 47.41,
    pairwise: [45.93, 51.48, 50.74, 48.52, 48.89, 45.56, 48.15, 52.22, 47.78, 48.52],
    likert: [47.02, 50.30, 46.99, 50.90, 47.95, 48.94, 47.67],
    additive: [47.96, 49.85, 47.19, 49.40, 49.44, 47.41, 46.37],
    reward: [52.22, 50.74, 50.56],
    beam: [43.33, 52.59, 51.48, 54.07, 52.59, 48.52, 45.19, 54.81, 52.96, 50.74, 58.15],
    lookahead: [46.67, 54.81, 53.70, 58.52, 50.37, 51.11, 47.04, 54.81, 55.93, 52.96, 62.59],
    refined: [48.15, 49.26, 47.41, 47.78, 48.15, 48.52],
    last: [47.78, 48.52, 47.41, 46.67, 47.78, 48.52],
  },
  {
    model: 'Qwen2.5-32B-Instruct', greedy: 75.19,
    pairwise: [70.00, 71.11, 67.41, 72.96, 68.52, 68.89, 70.37, 68.89, 70.37, 67.78],
    likert: [70.17, 69.68, 70.81, 71.06, 70.30, 70.81, 69.36],
    additive: [69.64, 70.62, 70.85, 70.51, 70.47, 70.62, 71.35],
    reward: [69.63, 68.70, 71.30],
    beam: [69.63, 70.74, 71.85, 74.07, 72.59, 69.63, 70.74, 74.44, 75.56, 71.11, 74.44],
    lookahead: [68.89, 72.22, 72.22, 74.07, 73.33, 73.33, 70.00, 78.15, 74.07, 72.22, 78.52],
    refined: [73.33, 74.81, 75.33, 75.19, 74.44, 74.81],
    last: [73.33, 74.07, 75.19, 74.81, 74.81, 75.19],
  },
  {
    model: 'Qwen2.5-72B-Instruct', greedy: 71.48,
    pairwise: [65.93, 66.30, 70.00, 66.67, 68.52, 68.15, 67.41, 70.37, 67.78, 68.52],
    likert: [64.95, 68.09, 67.42, 67.40, 66.43, 66.99, 68.50],
    additive: [67.32, 67.79, 66.58, 67.14, 67.74, 67.98, 66.39],
    reward: [68.15, 68.70, 67.41],
    beam: [73.70, 69.26, 71.85, 70.74, 72.59, 69.63, 74.81, 75.93, 73.33, 72.96, 77.04],
    lookahead: [69.26, 70.37, 71.11, 72.96, 70.74, 69.26, 70.37, 74.81, 72.96, 74.44, 75.56],
    refined: [71.85, 70.74, 71.11, 71.85, 71.11, 71.48],
    last: [71.48, 71.48, 71.11, 71.85, 71.11, 71.48],
  },
  {
    model: 'Qwen-2.5-Math 7B', greedy: 62.96,
    pairwise: [65.19, 70.37, 68.15, 67.04, 67.78, 67.41, 72.59, 70.00, 70.37, 66.67],
    likert: [64.47, 65.88, 66.41, 67.26, 64.20, 68.44, 66.08],
    additive: [61.98, 68.10, 67.15, 66.89, 67.19, 67.43, 64.68],
    reward: [67.78, 70.00, 68.15],
    beam: [65.19, 67.04, 66.67, 66.30, 70.74, 66.67, 67.04, 67.78, 67.41, 65.56, 70.37],
    lookahead: [56.67, 65.56, 64.44, 64.44, 63.70, 64.07, 62.96, 73.70, 69.63, 68.52, 75.93],
  },
  {
    model: 'DeepSeek-Math-7B-Instruct', greedy: 26.30,
    pairwise: [27.04, 42.59, 38.52, 34.44, 39.26, 25.56, 42.96, 40.00, 39.63, 30.74],
    likert: [26.70, 31.83, 29.15, 33.02, 30.52, 39.11, 31.96],
    additive: [27.55, 34.02, 29.36, 31.84, 29.61, 37.14, 28.84],
    reward: [39.44, 41.48, 34.81],
    beam: [24.07, 32.96, 28.52, 31.48, 29.26, 28.15, 27.41, 41.11, 35.93, 36.67, 44.44],
    lookahead: [22.96, 35.93, 31.11, 37.41, 33.33, 36.30, 28.15, 44.07, 38.89, 37.78, 50.37],
  },
];

// Table 2 and Appendix A.2 give these judge labels in the columns of each report.
const prm = 'Qwen2.5-Math-PRM-7B';
const p7 = 'Prometheus-v2.0 7B', p8x7 = 'Prometheus-v2.0 8x7B';
const s8 = 'SFR-Judge 8B', s12 = 'SFR-Judge 12B', s70 = 'SFR-Judge 70B';
const sc8 = 'Skywork-Critic 8B', sc70 = 'Skywork-Critic 70B';
const off = 'OffsetBias 8B', ste = 'Self-Taught-Evaluator 70B', thm = 'Themis 8B';
const llama = 'Llama-3.1-8B-Instruct';
const pairwise = [p7, s8, sc8, off, s12, p8x7, s70, sc70, ste, llama];
const critique = [p7, s8, thm, s12, p8x7, s70];
const single = [...critique, llama];
const reward = ['Llama-3-OffsetBias-RM-8B', 'Skywork-Reward-Llama-3.1-8B-v0.2', 'Skywork-Reward-Gemma-2-27B-v0.2'];
const beam = [p7, s8, sc8, off, thm, s12, p8x7, s70, sc70, ste, prm];

function comparisonRows(): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  const submitter = 'Zhou et al. (JETTS)';
  const prefix = 'JETTS, zero-shot, GPT-4o grading, ';
  for (const e of experiments) {
    const { model } = e;
    rows.push({ model, score: e.greedy, submitter, setting: prefix + 'greedy', link: jetts + '#page=21' });
    function methods(page: number, method: string, judges: string[], scores: number[], last?: number[]) {
      if (judges.length !== scores.length || (last && last.length !== scores.length)) {
        throw new Error('JETTS judge columns changed');
      }
      judges.forEach((judge, c) => {
        rows.push({
          model, submitter, score: scores[c], link: jetts + '#page=' + page,
          setting: prefix + method,
          harness: 'JETTS with ' + judge,
          ...(model === judge ? {} : { models: [model, judge] }),
          ...(last ? { metrics: { last: last[c] } } : {}),
        });
      });
    }
    // Tables 3–5 share greedy and reward baselines. Read each once. Omit oracle, random and Best RM.
    methods(21, 'pairwise reranking of 10 responses', pairwise, e.pairwise);
    methods(22, 'Likert reranking of 10 responses', single, e.likert);
    methods(23, 'additive reranking of 10 responses', single, e.additive);
    methods(22, 'reward reranking of 10 responses', reward, e.reward);
    methods(28, 'beam search (10, 2), no lookahead', beam, e.beam);
    methods(28, 'beam search (10, 2), lookahead', beam, e.lookahead);
    if (e.refined) methods(29, 'critique refinement (1, 9)', critique, e.refined, e.last);
  }
  return rows;
}

export default {
  benchmark: 'champ',
  url: 'https://arxiv.org/abs/2401.06961',
  feed,
  static: 'paper',
  terms: 'CHAMP by Mao, Kim and Zhou (CC BY 4.0) and JETTS by Zhou et al. publish these aggregate results. Each row links to its report.',
  headline: 'Final-answer accuracy on 270 problems. CHAMP used GPT-4 for grading. JETTS used GPT-4o and reports generator-only and judge-assisted runs separately.',
  // Graders differ. Preserve both printed reports as static results with per-row attribution and links.
  harnesses: 'system',
  aliases: {
    'gpt-3.5-turbo-16k-0613': 'gpt-3-5-turbo-16k',
    'chat-bison-001': 'palm-2-m',
  },
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const authors = await authorRows();
    const independent = await paperChartRows(jetts, jettsSha, comparisonRows());
    return checked([...authors, ...independent], 334);
  },
} satisfies Leaderboard;
