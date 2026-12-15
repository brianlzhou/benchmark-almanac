// Check the full source for additional cells outside the standard table layout.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const spec: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'dolomites',
  paper: '2405.05938',
  terms:
    'Results from Table 4, Table 3, Table 5, Table 7 of arXiv:2405.05938. The paper lists CC BY 4.0. Additional values come from Tables 4 and 7 captions.',
  headline:
    'Table 4 reports the Claude 3 Opus judge’s win rate (%) against GPT-4 Turbo Preview, counting ties as half a win. The paper quotes ±3 points.',
  stats: {
    judgeGPT: { name: 'Win rate · GPT-4 judge', unit: '%', better: 'higher' },
    judgeGemini: { name: 'Win rate · Gemini 1.5 0409 judge', unit: '%', better: 'higher' },
    avgLength: { name: 'Average response length', unit: 'tokens' },
    sectionPresence: { name: 'Section presence', unit: '%', better: 'higher' },
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    hmean: { name: 'NLI harmonic mean', unit: 'score', better: 'higher' },
    nliForward: { name: 'Forward NLI', unit: 'score', better: 'higher' },
    nliForwardLower: { name: 'Forward NLI · 95% lower bound', unit: 'score' },
    nliForwardUpper: { name: 'Forward NLI · 95% upper bound', unit: 'score' },
    nliReverse: { name: 'Reverse NLI', unit: 'score', better: 'higher' },
    nliReverseLower: { name: 'Reverse NLI · 95% lower bound', unit: 'score' },
    nliReverseUpper: { name: 'Reverse NLI · 95% upper bound', unit: 'score' },
    taskAdherence: { name: 'Task adherence', unit: 'score', better: 'higher' },
    factualCorrectness: { name: 'Factual correctness', unit: 'score', better: 'higher' },
    depth: { name: 'Depth', unit: 'score', better: 'higher' },
    completeness: { name: 'Completeness', unit: 'score', better: 'higher' },
    coherence: { name: 'Coherence', unit: 'score', better: 'higher' },
    averageRating: { name: 'Average rating', unit: 'score', better: 'higher' },
    lengthPenaltyGPT4Judge: { name: 'Length penalty · GPT-4 judge', unit: '%', better: 'higher' },
    lengthPenaltyClaude3OpusJudge: { name: 'Length penalty · Claude 3 Opus judge', unit: '%', better: 'higher' },
    lengthPenaltyGemini150409Judge: { name: 'Length penalty · Gemini 1.5 0409 judge', unit: '%', better: 'higher' },
    winMargin: { name: 'Reported win-rate margin (percentage points)', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: 'c2084de6aadaa1657257',
      rows: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
      model: 0,
      score: 2,
      figureDigest: 'da4752ebbc22254cb50b',
      names: {
        '1': 'Claude 3 Opus',
        '2': 'Command-R-Plus (snapshot unspecified)',
        '3': 'Gemini 1.5 Pro Latest (snapshot unspecified)',
        '4': 'Gemini 1.5 Pro (Vertex preview 0409, Dolomites)',
        '5': 'gemini-pro (snapshot unspecified)',
        '6': 'GPT-3.5 Turbo (snapshot unspecified)',
        '8': 'Mistral Large Latest (snapshot unspecified)',
        '9': 'Mixtral-8x22B-Instruct-v0.1',
        '10': 'Mixtral-8x7B-v0.1',
        '11': 'OLMo-7B-Instruct',
      },
      setting: 'Temperature 0.1, up to 4,096 tokens within the model limit',
      metrics: { judgeGPT: 1, judgeGemini: 3 },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: '342ee5435c595292c92f',
          rows: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
          model: 0,
          metrics: {
            avgLength: 1,
            sectionPresence: 2,
            bleurt: 3,
            rouge: 4,
            hmean: 7,
            nliForward: 5,
            nliForwardLower: [5, 1, 'lower'],
            nliForwardUpper: [5, 1, 'upper'],
            nliReverse: 6,
            nliReverseLower: [6, 1, 'lower'],
            nliReverseUpper: [6, 1, 'upper'],
          },
          figureDigest: '34925934f61f0ba26b60',
        },
        {
          anchor: 'S5.T5',
          digest: '4e92664b60f7af615e37',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          model: 0,
          metrics: { taskAdherence: 1, factualCorrectness: 2, depth: 3, completeness: 4, coherence: 5, averageRating: 6 },
          figureDigest: '2cf50782a8cfecd6dc81',
        },
        {
          anchor: 'A2.T7',
          digest: 'c1dddbb2044f5b389264',
          rows: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11],
          model: 0,
          metrics: { lengthPenaltyGPT4Judge: 1, lengthPenaltyClaude3OpusJudge: 2, lengthPenaltyGemini150409Judge: 3 },
          figureDigest: '3f05bde2c6de3c11c384',
        },
      ],
    },
  ],
};
const additions: (Pick<LeaderboardRow, 'model' | 'low' | 'high' | 'metrics'> & { index: number })[] = [
  { index: 0, model: 'Claude 3 Opus', metrics: { winMargin: 3 } },
  { index: 1, model: 'Command-R-Plus (snapshot unspecified)', metrics: { winMargin: 3 } },
  { index: 2, model: 'Gemini 1.5 Pro Latest (snapshot unspecified)', metrics: { winMargin: 3 } },
  { index: 3, model: 'Gemini 1.5 Pro (Vertex preview 0409, Dolomites)', metrics: { winMargin: 3 } },
  { index: 4, model: 'gemini-pro (snapshot unspecified)', metrics: { winMargin: 3 } },
  { index: 5, model: 'GPT-3.5 Turbo (snapshot unspecified)', metrics: { winMargin: 3 } },
  { index: 6, model: 'Mistral Large Latest (snapshot unspecified)', metrics: { winMargin: 3 } },
  { index: 7, model: 'Mixtral-8x22B-Instruct-v0.1', metrics: { winMargin: 3 } },
  { index: 8, model: 'Mixtral-8x7B-v0.1', metrics: { winMargin: 3 } },
  { index: 9, model: 'OLMo-7B-Instruct', metrics: { winMargin: 3 } },
];
const board: Leaderboard = {
  ...publishedArxiv(spec),
  async fetch() {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '85d83d1896263d13e7416da485052f346f20ecd16905748f4e9a1f01c9bde5ea'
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
