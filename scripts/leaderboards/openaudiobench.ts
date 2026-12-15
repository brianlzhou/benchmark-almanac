// OpenAudioBench (introduced in the Baichuan-Omni-1.5 report) evaluates spoken question answering across five subsets on mixed scales: percentage accuracy for Reasoning QA and Llama Questions, and 0 to 10 scores for Web Questions, TriviaQA and AlpacaEval.
// Table 11 reports all five subsets across 5 models in speech-to-text (s->t) and speech-to-speech (s->s) settings (6 rows).
// Because the five subsets mix incompatible units without a combined overall score, this importer uses Reasoning QA accuracy (%) as the primary headline and preserves all other subsets as parts or stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2501.15368';

const board: Leaderboard = {
  benchmark: 'openaudiobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2501.15368',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2501.15368 with robots.txt allowing HTML access.',
  aliases: {
    'MiniCPM-o 2.6 (7B)': 'minicpm-o-2-6',
    'Baichuan-Omni-1.5 (7B)': 'baichuan-omni-1-5',
  },
  headline: 'Table 11 reports five OpenAudioBench tasks on incompatible scales (percentage accuracy and 0 to 10 scores) without a combined overall score, so this uses Reasoning QA accuracy (%) as the primary headline.',
  parts: {
    reasoningQa: { name: 'Reasoning QA', unit: '%', better: 'higher' },
    llamaQuestions: { name: 'Llama Questions', unit: '%', better: 'higher' },
  },
  stats: {
    webQuestions: { name: 'Web Questions (0 to 10)', unit: 'score', better: 'higher' },
    triviaQa: { name: 'TriviaQA (0 to 10)', unit: 'score', better: 'higher' },
    alpacaEval: { name: 'AlpacaEval (1 to 10)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Reasoning QA' && g[1]?.[3] === 'Llama Questions');
    if (!t) throw new Error('OpenAudioBench Table 11 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const model = (r[0] ?? '').replace(/[∇♢□∗*]+/g, '').trim();
      if (!model || /^(Proprietary|Open-source)/i.test(model)) continue;

      const addSetting = (setting: string, offset: number) => {
        const rq = num(r[1 + offset]);
        const lq = num(r[3 + offset]);
        const wq = num(r[5 + offset]);
        const tq = num(r[7 + offset]);
        const ae = num(r[9 + offset]);
        if (rq === undefined) return;
        const metrics: Record<string, number> = { reasoningQa: rq };
        if (lq !== undefined) metrics.llamaQuestions = lq;
        if (wq !== undefined) metrics.webQuestions = wq;
        if (tq !== undefined) metrics.triviaQa = tq;
        if (ae !== undefined) metrics.alpacaEval = ae;
        rows.push({ model, setting, score: rq, metrics });
      };

      addSetting('Speech-to-text', 0);
      addSetting('Speech-to-speech', 1);
    }
    return checked(rows, 6);
  },
};

export default board;
