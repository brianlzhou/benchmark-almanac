// Check the full source for additional cells outside the standard table layout.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const spec: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'easy-problems-llms-get-wrong',
  paper: '2405.19616',
  terms:
    'Results from Table 4, Table 10, Table 5 of arXiv:2405.19616. The paper lists CC BY-NC-SA 4.0. Additional values come from Tables 4 and 10 (ranges).',
  headline:
    'Tables 4 and 5 give the authors’ mean manual scores (%) on 30 questions, before and after clarification. The original scores include bootstrap 95% confidence intervals.',
  stats: {
    autoMean: { name: 'GPT-4 Turbo scoring · Average over 10 runs', unit: '%', better: 'higher' },
    absoluteGain: { name: 'Absolute gain (percentage points)', unit: 'score', better: 'higher' },
    relativeGain: { name: 'Relative gain', unit: '%', better: 'higher' },
    autoMin: { name: 'GPT-4 Turbo scoring · Minimum across 10 runs', unit: '%', better: 'higher' },
    autoMax: { name: 'GPT-4 Turbo scoring · Maximum across 10 runs', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '63280ca986a3324cf17a',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 1,
      figureDigest: '2154826c18980ebfe9a1',
      names: {
        '1': 'gpt-4-0125-preview',
        '2': 'Claude 3 Opus',
        '3': 'gemini-1.5-pro-001',
        '4': 'Mistral Large (mistral-large-latest, snapshot unspecified)',
        '5': 'Llama 3 70B Instruct',
        '6': 'open-mixtral-8x22b',
        '7': 'gemini-1.0-pro-002',
      },
      setting: 'Original questions, temperature 0 where available',
      supplements: [
        {
          anchor: 'S9.T10',
          digest: '83d2e80a51e0be5388de',
          rows: [1, 2, 3, 4, 5, 6, 7],
          model: 0,
          metrics: { autoMean: 1 },
          figureDigest: '78871584265bc7acbf69',
        },
      ],
    },
    {
      anchor: 'S4.T5',
      digest: 'd0f9792a6d8679d328eb',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 1,
      figureDigest: '83fb70160e887397bc21',
      names: {
        '2': 'gpt-4-0125-preview',
        '3': 'Claude 3 Opus',
        '4': 'Llama 3 70B Instruct',
        '5': 'Mistral Large (mistral-large-latest, snapshot unspecified)',
        '6': 'open-mixtral-8x22b',
        '7': 'gemini-1.5-pro-001',
        '8': 'gemini-1.0-pro-002',
      },
      setting: 'After clarification, temperature 0 where available',
      metrics: { absoluteGain: 2, relativeGain: 3 },
    },
  ],
};
const additions: (Pick<LeaderboardRow, 'model' | 'low' | 'high' | 'metrics'> & { index: number })[] = [
  { index: 0, model: 'gpt-4-0125-preview', low: 23, high: 55, metrics: { autoMin: 45, autoMax: 65 } },
  { index: 1, model: 'Claude 3 Opus', low: 21, high: 52, metrics: { autoMin: 43, autoMax: 63 } },
  { index: 2, model: 'gemini-1.5-pro-001', low: 15, high: 45, metrics: { autoMin: 39, autoMax: 58 } },
  {
    index: 3,
    model: 'Mistral Large (mistral-large-latest, snapshot unspecified)',
    low: 15,
    high: 42,
    metrics: { autoMin: 35, autoMax: 55 },
  },
  { index: 4, model: 'Llama 3 70B Instruct', low: 14, high: 43, metrics: { autoMin: 40, autoMax: 51 } },
  { index: 5, model: 'open-mixtral-8x22b', low: 7, high: 34, metrics: { autoMin: 33, autoMax: 47 } },
  { index: 6, model: 'gemini-1.0-pro-002', low: 6, high: 29, metrics: { autoMin: 25, autoMax: 38 } },
];
const board: Leaderboard = {
  ...publishedArxiv(spec),
  async fetch() {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '1f8ac78e4cc14a3cc0b972c3b24f07c3d9c5de226acdcc99c07fa43ee4a54e94'
    )
      throw Error('Paper changed. Recheck the extra cells.');
    const rows = publishedRows(html, spec.blocks);
    for (const { index, model, metrics, ...bounds } of additions) {
      const row = rows[index];
      if (!row || row.model !== model) throw Error('Mismatched supplemental row');
      for (const k of Object.keys(metrics ?? {}))
        if (row.metrics?.[k] !== undefined) throw Error('Duplicate supplemental field');
      Object.assign(row, bounds);
      if (metrics) row.metrics = { ...row.metrics, ...metrics };
    }
    return rows.concat([]);
  },
};
export default board;
