import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

const board = publishedArxiv({
  benchmark: 'agentsnet',
  paper: '2507.08616',
  terms: 'Results from Table 2, Table 3, Table 4 of arXiv:2507.08616. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports the fraction of instances that the entire network solves, as a percentage. The reported standard errors are in percentage points. Table 4 gives task-specific soft scores. The paper lists both March and May previews for the single Gemini 2.5 Pro row. The project site gives two costs per complete evaluation.',
  costPer: 'run',
  aliases: { 'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025' },
  parts: {
    task1: { name: 'Coloring', unit: '%', better: 'higher', group: 'Fully solved' },
    task2: { name: 'Consensus', unit: '%', better: 'higher', group: 'Fully solved' },
    task3: { name: 'Leader Election', unit: '%', better: 'higher', group: 'Fully solved' },
    task4: { name: 'Matching', unit: '%', better: 'higher', group: 'Fully solved' },
    task5: { name: 'Vertex Cover', unit: '%', better: 'higher', group: 'Fully solved' },
    soft1: { name: 'Coloring', unit: '%', better: 'higher', group: 'Soft score' },
    soft2: { name: 'Consensus', unit: '%', better: 'higher', group: 'Soft score' },
    soft3: { name: 'Leader Election', unit: '%', better: 'higher', group: 'Soft score' },
    soft4: { name: 'Matching', unit: '%', better: 'higher', group: 'Soft score' },
    soft5: { name: 'Vertex Cover', unit: '%', better: 'higher', group: 'Soft score' },
  },
  stats: {
    err1: { name: 'Coloring standard error (percentage points)', unit: 'score' },
    err2: { name: 'Consensus standard error (percentage points)', unit: 'score' },
    err3: { name: 'Leader Election standard error (percentage points)', unit: 'score' },
    err4: { name: 'Matching standard error (percentage points)', unit: 'score' },
    err5: { name: 'Vertex Cover standard error (percentage points)', unit: 'score' },
    err6: { name: 'AgentsNet standard error (percentage points)', unit: 'score' },
    softErr1: { name: 'Coloring soft score standard error (percentage points)', unit: 'score' },
    softErr2: { name: 'Consensus soft score standard error (percentage points)', unit: 'score' },
    softErr3: { name: 'Leader Election soft score standard error (percentage points)', unit: 'score' },
    softErr4: { name: 'Matching soft score standard error (percentage points)', unit: 'score' },
    softErr5: { name: 'Vertex Cover soft score standard error (percentage points)', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '172f8183d854b45238f4',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: [6, 100],
      figureDigest: '3db682b905dc418c9f22',
      names: {
        '1': 'claude-3-5-haiku-20241022',
        '2': 'claude-3-7-sonnet-20250219',
        '3': 'gpt-4.1-mini',
        '4': 'gemini-2.0-flash (snapshot unspecified)',
        '5': 'gemini-2.5-flash-preview-04-17',
        '6': 'gemini-2.5-flash-preview-04-17',
        '7': 'gemini-2.5-pro-preview-03-25 and gemini-2.5-pro-preview-05-06 (combined)',
        '8': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
        '9': 'meta-llama/Llama-4-Scout-17B-16E-Instruct',
        '10': 'o4-mini',
      },
      settings: {
        '1': 'Anthropic',
        '2': 'Anthropic',
        '3': 'OpenAI',
        '4': 'Google',
        '5': 'Google, Flash',
        '6': 'Google, Flash Thinking',
        '7': 'Google',
        '8': 'Together AI',
        '9': 'Together AI',
        '10': 'OpenAI',
      },
      metrics: {
        task1: [1, 100],
        task2: [2, 100],
        task3: [3, 100],
        task4: [4, 100],
        task5: [5, 100],
        err1: [1, 100, 'parentheses'],
        err2: [2, 100, 'parentheses'],
        err3: [3, 100, 'parentheses'],
        err4: [4, 100, 'parentheses'],
        err5: [5, 100, 'parentheses'],
        err6: [6, 100, 'parentheses'],
      },
      supplements: [
        {
          anchor: 'A1.T3',
          digest: '1c60a2e2dec37ab602c7',
          rows: [1, 2, 3, 5, 6, 7, 8, 10, 11, 4],
          model: 0,
          metrics: {},
          figureDigest: '4e138c057824762f831d',
        },
        {
          anchor: 'A1.T3',
          digest: '1c60a2e2dec37ab602c7',
          rows: [1, 2, 3, 5, 6, 7, 9, 10, 11, 4],
          model: 0,
          metrics: {},
          figureDigest: '4e138c057824762f831d',
        },
        {
          anchor: 'A2.T4',
          digest: '31360d497d2553926f27',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          model: 0,
          metrics: {
            soft1: [1, 100],
            soft2: [2, 100],
            soft3: [3, 100],
            soft4: [4, 100],
            soft5: [5, 100],
            softErr1: [1, 100, 'parentheses'],
            softErr2: [2, 100, 'parentheses'],
            softErr3: [3, 100, 'parentheses'],
            softErr4: [4, 100, 'parentheses'],
            softErr5: [5, 100, 'parentheses'],
          },
          figureDigest: '4f04e79ab6517d0b79eb',
        },
      ],
    },
  ],
});

const supplement = 'https://agentsnet.graphben.ch/';
export default {
  ...board,
  terms:
    'Results from Table 2, Table 3, Table 4 of arXiv:2507.08616. The paper lists CC BY 4.0. The two full evaluation costs come from the project’s Cost-Performance Trade-offs section at https://agentsnet.graphben.ch/.',
  async fetch() {
    const rows = await board.fetch();
    const body = await fetchText(supplement, {}, 1);
    if (
      createHash('sha256').update(body).digest('hex') !== 'cbb9da4358892c1c9aea3bfe914ab01f18c4bed61dd8f7d7d50774f98ad5a3e4'
    )
      throw new Error('Review changed author supplement');

    const prices = body.match(
      /Gemini 2\.5 Flash emerges[^<]*Claude 3\.7 Sonnet \(69% vs 70%\)[^<]*\(\$([\d.]+) vs \$([\d.]+)\)/,
    );
    if (!prices) throw new Error('Missing AgentsNet costs');
    const flash = rows.filter((r) => r.model === 'gemini-2.5-flash-preview-04-17' && r.setting === 'Google, Flash');
    const claude = rows.filter((r) => r.model === 'claude-3-7-sonnet-20250219');
    if (flash.length !== 1 || claude.length !== 1 || flash[0].score !== 69 || claude[0].score !== 70)
      throw new Error('Review AgentsNet cost labels');
    flash[0].cost = Number(prices[1]);
    claude[0].cost = Number(prices[2]);

    return rows;
  },
};
