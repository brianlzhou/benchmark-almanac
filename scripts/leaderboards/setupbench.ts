import type { LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'setupbench',
  paper: '2507.09063',
  terms:
    'Results from Table 2, Table 3, Table 4, Section 4, resource usage of arXiv:2507.09063. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 2 reports the percentage of 93 tasks that OpenHands resolved within two hours. Average tokens include all language model tokens. The comparison with optimal actions covers a separate ten-repository study.',
  reference: ['OpenHands'],
  parts: {
    service: { name: 'Background-service setup', unit: '%', better: 'higher' },
    database: { name: 'Local-DB setup', unit: '%', better: 'higher' },
    repository: { name: 'Repo setup', unit: '%', better: 'higher' },
    dependency: { name: 'Dependency resolution', unit: '%', better: 'higher' },
  },
  stats: {
    totalTokens: { name: 'Average total tokens', unit: 'tokens', better: 'lower' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
    serviceTokens: { name: 'Background-service setup · Average total tokens', unit: 'tokens', better: 'lower' },
    serviceSteps: { name: 'Background-service setup · Average steps', unit: 'count', better: 'lower' },
    databaseTokens: { name: 'Local-DB setup · Average total tokens', unit: 'tokens', better: 'lower' },
    databaseSteps: { name: 'Local-DB setup · Average steps', unit: 'count', better: 'lower' },
    repositoryTokens: { name: 'Repo setup · Average total tokens', unit: 'tokens', better: 'lower' },
    repositorySteps: { name: 'Repo setup · Average steps', unit: 'count', better: 'lower' },
    dependencyTokens: { name: 'Dependency resolution · Average total tokens', unit: 'tokens', better: 'lower' },
    dependencySteps: { name: 'Dependency resolution · Average steps', unit: 'count', better: 'lower' },
    repo1: { name: 'openai/whisper · Steps', unit: 'count', better: 'lower' },
    repo2: { name: 'madmaze/pytesseract · Steps', unit: 'count', better: 'lower' },
    repo3: { name: 'TA-Lib/ta-lib-python · Steps', unit: 'count', better: 'lower' },
    repo4: { name: 'spring-projects/spring-petclinic · Steps', unit: 'count', better: 'lower' },
    repo5: { name: 'apache/cassandra · Steps', unit: 'count', better: 'lower' },
    repo6: { name: 'habitat-sh/habitat · Steps', unit: 'count', better: 'lower' },
    repo7: { name: 'servo/servo · Steps', unit: 'count', better: 'lower' },
    repo8: { name: 'monero-project/monero · Steps', unit: 'count', better: 'lower' },
    repo9: { name: 'prometheus/prometheus · Steps', unit: 'count', better: 'lower' },
    repo10: { name: 'caddyserver/caddy · Steps', unit: 'count', better: 'lower' },
    waste1: { name: 'Ten repositories · Total steps', unit: 'count' },
    waste2: { name: 'Ten repositories · Optimal steps', unit: 'count' },
    waste3: { name: 'Ten repositories · Wasted steps', unit: 'count' },
    wastedShare: { name: 'Ten repositories · Wasted steps share', unit: '%', better: 'lower' },
    runTokens: { name: 'Total tokens for the evaluation', unit: 'tokens', better: 'lower' },
    runSteps: { name: 'Total tool steps for the evaluation', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S2.T2',
      digest: 'afbb0154de380fda09dc',
      rows: [21, 22, 23, 24, 25],
      model: 1,
      score: 2,
      figureDigest: '95f1a3043e7f1b64abe9',
      names: {
        '21': 'GPT-4o (snapshot unspecified)',
        '22': 'GPT-4.1',
        '23': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '24': 'Claude 3.7 Sonnet',
        '25': 'Claude 4 Sonnet',
      },
      setting: 'Two-hour limit',
      harness: 'OpenHands',
      metrics: { totalTokens: [3, 1, 'kilo'], steps: 4 },
      supplements: [
        {
          anchor: 'S2.T2',
          digest: 'afbb0154de380fda09dc',
          rows: [1, 2, 3, 4, 5],
          model: 1,
          metrics: { service: 2, serviceTokens: [3, 1, 'kilo'], serviceSteps: 4 },
          figureDigest: '95f1a3043e7f1b64abe9',
        },
        {
          anchor: 'S2.T2',
          digest: 'afbb0154de380fda09dc',
          rows: [6, 7, 8, 9, 10],
          model: 1,
          metrics: { database: 2, databaseTokens: [3, 1, 'kilo'], databaseSteps: 4 },
          figureDigest: '95f1a3043e7f1b64abe9',
        },
        {
          anchor: 'S2.T2',
          digest: 'afbb0154de380fda09dc',
          rows: [11, 12, 13, 14, 15],
          model: 1,
          metrics: { repository: 2, repositoryTokens: [3, 1, 'kilo'], repositorySteps: 4 },
          figureDigest: '95f1a3043e7f1b64abe9',
        },
        {
          anchor: 'S2.T2',
          digest: 'afbb0154de380fda09dc',
          rows: [16, 17, 18, 19, 20],
          model: 1,
          metrics: { dependency: 2, dependencyTokens: [3, 1, 'kilo'], dependencySteps: 4 },
          figureDigest: '95f1a3043e7f1b64abe9',
        },
        {
          anchor: 'S3.T3',
          digest: 'abc147f7b7bb1f652f77',
          rows: [7, 8, 9, 10, 11],
          model: 1,
          metrics: { repo1: 2, repo2: 3, repo3: 4, repo4: 5, repo5: 6, repo6: 7, repo7: 8, repo8: 9, repo9: 10, repo10: 11 },
          transpose: true,
          labels: { 'GPT 4o': '4o', 'GPT 4.1': '4.1', 'Claude 3.5': '3.5', 'Claude 3.7': '3.7', 'Claude 4': '4' },
          figureDigest: 'd01e9d85b6658e7a3872',
        },
        {
          anchor: 'S3.T4',
          digest: 'd0b59df35e55d165e3b6',
          rows: [4, 5, 1, 2, 3],
          model: 0,
          metrics: { waste1: 1, waste2: 2, waste3: 3, wastedShare: 4 },
          labels: {
            'GPT 4o': 'GPT 4o',
            'GPT 4.1': 'GPT 4.1',
            'Claude 3.5': 'Claude 3.5 Sonnet',
            'Claude 3.7': 'Claude 3.7 Sonnet',
            'Claude 4': 'Claude 4 Sonnet',
          },
          figureDigest: 'b57ca40b61bddd25bb5e',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(config);
// Additional published values in Section 4, resource usage. Check this HTML fragment as well as the table digests.
const extra: Array<Pick<LeaderboardRow, 'score' | 'agentOrg' | 'metrics' | 'cost' | 'tokens'>> = [
  { score: 34.4 },
  { score: 50.5, metrics: { runTokens: 40100000, runSteps: 2715 } },
  { score: 53.8, metrics: { runTokens: 37700000, runSteps: 1793 } },
  { score: 57.0 },
  { score: 62.4, metrics: { runTokens: 104900000, runSteps: 4377 } },
];
export default {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    const start = '<p id="S4.SS0.SSS0.Px3.p1.1"';
    const end = '</p>';
    const at = html.indexOf(start);
    const until = html.indexOf(end, at);
    if (
      at < 0 ||
      at !== html.lastIndexOf(start) ||
      until < at ||
      createHash('sha256')
        .update(html.slice(at, until + end.length))
        .digest('hex') !== 'ed42a7c6723f59edc1d1c68394c92ef7f3f7c5588f4cc3b22cf03d47cf69f4cb'
    ) {
      throw new Error('Review changed paper supplement S4.SS0.SSS0.Px3.p1.1');
    }
    const rows = publishedRows(html, config.blocks);
    if (rows.length !== extra.length) throw new Error('Unexpected paper row count');
    for (const [i, row] of rows.entries()) {
      const { score, metrics, ...fields } = extra[i];
      if (Math.abs(score - row.score) > 1e-9) throw new Error('Review supplement at row ' + i);
      for (const key of Object.keys(fields)) if (key in row) throw new Error('Repeated field ' + key);
      for (const key of Object.keys(metrics ?? {}))
        if (row.metrics?.[key] !== undefined) throw new Error('Repeated measure ' + key);
      Object.assign(row, fields);
      if (metrics) row.metrics = { ...row.metrics, ...metrics };
    }
    return rows;
  },
};
