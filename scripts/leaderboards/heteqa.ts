import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

const paper = publishedArxiv({
  benchmark: 'heteqa',
  paper: '2506.10380',
  terms:
    'Results from Table 1, Table 4 of arXiv:2506.10380. The preprint has the arXiv.org perpetual non-exclusive license. The EMNLP 2025 paper supplies Table 2 under CC BY 4.0.',
  headline:
    'Table 1 reports HeteQA accuracy with an LLM judge. The paper separates single-source and multi-source questions. Table 4 gives exact match for selected methods.',
  reference: ['Direct'],
  harnesses: 'system',
  parts: { singleSource: { name: 'Single source' }, multipleSources: { name: 'Multiple sources' } },
  stats: {
    exact: { name: 'Exact match', unit: '%', better: 'higher' },
    totalLatency: { name: 'Total latency', unit: 'seconds', better: 'lower', note: 'Table 2 of the EMNLP paper corrects the method labels in the preprint.' },
    avgLatencyPerStep: { name: 'Average latency per step', unit: 'seconds', better: 'lower', note: 'Table 2 of the EMNLP paper reports the time per step for Qwen2.5-72B-Instruct.' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: 'bd7985735be7a56ed5e0',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 6,
      figureDigest: 'd7451170b6f7286079e7',
      names: {
        '2': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '5': 'Qwen2.5-72B-Instruct',
        '6': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '8': 'Qwen2.5-72B-Instruct',
      },
      harnessNames: {
        '2': 'Direct',
        '3': 'Direct',
        '4': 'Direct',
        '5': 'Direct',
        '6': 'NaiveRAG',
        '7': 'NaiveRAG',
        '8': 'NaiveRAG',
      },
      metrics: { singleSource: 4, multipleSources: 5 },
      parameterCounts: { '5': 72, '8': 72 },
    },
    {
      anchor: 'S5.T1',
      digest: 'bd7985735be7a56ed5e0',
      rows: [9, 10, 11],
      model: 1,
      score: 6,
      figureDigest: 'd7451170b6f7286079e7',
      names: { '9': 'Claude 3.5 Sonnet (snapshot unspecified)', '11': 'Qwen2.5-72B-Instruct' },
      harnessNames: { '9': 'ReAct', '10': 'ReAct', '11': 'ReAct' },
      metrics: { singleSource: 4, multipleSources: 5 },
      supplements: [
        {
          anchor: 'A3.T4',
          digest: '9422dcdb0097ddeb242b',
          rows: [1, 2, 3],
          model: 1,
          metrics: { exact: 4 },
          figureDigest: '03a752ab54d6d0d78bda',
        },
      ],
      parameterCounts: { '11': 72 },
    },
    {
      anchor: 'S5.T1',
      digest: 'bd7985735be7a56ed5e0',
      rows: [13, 14, 15],
      model: 1,
      score: 6,
      figureDigest: 'd7451170b6f7286079e7',
      names: { '13': 'Claude 3.5 Sonnet (snapshot unspecified)', '15': 'Qwen2.5-72B-Instruct' },
      harnessNames: { '13': 'TableRAG', '14': 'TableRAG', '15': 'TableRAG' },
      metrics: { singleSource: 4, multipleSources: 5 },
      supplements: [
        {
          anchor: 'A3.T4',
          digest: '9422dcdb0097ddeb242b',
          rows: [5, 6, 7],
          model: 1,
          metrics: { exact: 4 },
          figureDigest: '03a752ab54d6d0d78bda',
        },
      ],
      parameterCounts: { '15': 72 },
    },
    {
      anchor: 'S5.T1',
      digest: 'bd7985735be7a56ed5e0',
      rows: [12],
      model: 0,
      score: 6,
      figureDigest: 'd7451170b6f7286079e7',
      metrics: { singleSource: 4, multipleSources: 5 },
      supplements: [
        {
          anchor: 'A3.T4',
          digest: '9422dcdb0097ddeb242b',
          rows: [4],
          model: 0,
          metrics: { exact: 4 },
          figureDigest: '03a752ab54d6d0d78bda',
        },
      ],
    },
  ],
});

// The EMNLP version reverses the two method labels in the arXiv latency table.
// Its Table 2 agrees with Section 6.2. Tables 1 and 4 identify the same HeteQA runs.
const conference = 'https://aclanthology.org/2025.emnlp-main.710.pdf';

const board: Leaderboard = {
  ...paper,
  async fetch() {
    const rows = await paper.fetch();
    const pages = (await pdfText(conference)).split('\f');
    const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
    const table = (page: number, count: number, digest: string) => {
      const lines = (pages[page - 1] ?? '').split('\n').map(clean).filter(Boolean).slice(0, count);
      if (createHash('sha256').update(lines.join('\n')).digest('hex') !== digest)
        throw new Error('HeteQA results changed on page ' + page);
      return lines;
    };
    if (!clean(pages[0]).startsWith('TableRAG: A Retrieval Augmented Generation Framework for Heterogeneous Document Reasoning') ||
        !/using Qwen-\s*72B-Instruct as a consistent backbone model/.test(pages[6] ?? '') ||
        !pages[6]?.includes('TableRAG incurs lower latency') || !pages[14]?.includes('Qwen2.5-72B-Instruct')) {
      throw new Error('Check the HeteQA paper and timing setup');
    }
    const main = table(6, 17, '0b565d3b5a5101c500664e7cb2fd3712704322cc72dbd86c1719263ae5a60380');
    const latency = table(7, 5, 'a1d968f0df87204a9a1c69fe4421deb85c7481b1fded428fd138a5fdcdecc084');
    const exact = table(14, 8, '04c336e39b56c1f89cbf4c3138479926bbeaebf6717c251bfbd26476a9745720');
    // HeteQA is the second pair of columns. The first pair describes WikiTQ.
    for (const [harness, mainIndex, exactIndex] of [['ReAct', 12, 3], ['TableRAG', 16, 7]] as const) {
      const [hit, ...more] = rows.filter(r => r.model === 'Qwen2.5-72B-Instruct' && r.harness === harness);
      const [single, multiple, score] = main[mainIndex].split(' ').slice(-3).map(Number);
      const match = Number(exact[exactIndex].split(' ').at(-1));
      const timing = latency.find(line => line.startsWith(harness + ' '))?.split(' ');
      if (more.length || !hit?.metrics || hit.score !== score || hit.metrics.singleSource !== single ||
          hit.metrics.multipleSources !== multiple || hit.metrics.exact !== match ||
          hit.params !== 72 || hit.link || !timing || timing.length !== 5) {
        throw new Error('Check the HeteQA timing join for ' + harness);
      }
      hit.metrics.totalLatency = Number(timing[3]);
      hit.metrics.avgLatencyPerStep = Number(timing[4]);
      hit.link = conference + '#page=7';
    }
    return rows;
  },
};
export default board;
