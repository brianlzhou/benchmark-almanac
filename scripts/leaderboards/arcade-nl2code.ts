import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// ACL 2023, Table 2, p. 131 (PDF page 6), both pass@30 columns. Table 1 on p. 129 defines both splits. Appendix E on pp. 143–144 describes sampling.
const rows: PaperComponents[] = [
  {
    model: 'InCoder 1B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 20.8, existing5: 30.9, existing30: 47.0, new1: 2.3, new5: 4.0, new30: 9.9 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 1,
  },
  {
    model: 'InCoder 6B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 28.2, existing5: 40.6, existing30: 56.2, new1: 3.5, new5: 7.1, new30: 15.8 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 6,
  },
  {
    model: 'CodeGen multi 350M',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 9.0, existing5: 13.6, existing30: 21.3, new1: 0.8, new5: 0.9, new30: 2.6 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 0.35,
  },
  {
    model: 'CodeGen multi 2B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 18.7, existing5: 25.9, existing30: 39.3, new1: 1.5, new5: 2.6, new30: 6.8 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 2,
  },
  {
    model: 'CodeGen multi 6B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 20.0, existing5: 28.5, existing30: 42.8, new1: 1.7, new5: 3.4, new30: 8.9 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 6,
  },
  {
    model: 'CodeGen multi 16B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 20.9, existing5: 31.4, existing30: 47.1, new1: 2.5, new5: 4.8, new30: 12.4 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 16,
  },
  {
    model: 'CodeGen mono 350M',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 11.3, existing5: 18.5, existing30: 32.8, new1: 1.5, new5: 1.9, new30: 5.1 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 0.35,
  },
  {
    model: 'CodeGen mono 2B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 24.7, existing5: 35.5, existing30: 52.9, new1: 3.1, new5: 6.3, new30: 16.0 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 2,
  },
  {
    model: 'CodeGen mono 6B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 28.7, existing5: 42.2, existing30: 60.9, new1: 4.0, new5: 8.6, new30: 20.4 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 6,
  },
  {
    model: 'CodeGen mono 16B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 32.6, existing5: 46.2, existing30: 63.9, new1: 6.1, new5: 12.1, new30: 25.2 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 16,
  },
  {
    model: 'code-cushman-001',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 38.1, existing5: 50.4, existing30: 68.8, new1: 8.9, new5: 14.5, new30: 31.0 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
  },
  {
    model: 'code-davinci-002',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 53.0, existing5: 66.3, existing30: 81.5, new1: 23.4, new5: 36.0, new30: 54.7 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
  },
  {
    model: 'PaLM 62B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 35.7, existing5: 49.4, existing30: 67.8, new1: 7.2, new5: 12.7, new30: 26.4 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 62,
  },
  {
    model: 'PaLM 62B (Python fine-tuned)',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 43.6, existing5: 58.8, existing30: 75.3, new1: 11.9, new5: 21.7, new30: 40.7 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 62,
  },
  {
    model: 'PaChiNCo 62B',
    setting: 'Notebook context · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 48.9, existing5: 64.3, existing30: 78.3, new1: 18.0, new5: 30.5, new30: 47.7 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 62,
  },
  {
    model: 'PaChiNCo 62B',
    setting: 'Notebook context · no schema description · 50 samples per problem · temperature 0.8',
    metrics: { existing1: 44.2, existing5: 60.0, existing30: 75.0, new1: 13.0, new5: 22.2, new30: 36.1 },
    link: 'https://aclanthology.org/2023.acl-long.9.pdf#page=6',
    params: 62,
  },
];

const board: Leaderboard = {
  benchmark: 'arcade-nl2code',
  url: 'https://aclanthology.org/2023.acl-long.9/',
  feed: 'https://aclanthology.org/2023.acl-long.9.pdf',
  terms: 'The authors report results for both ARCADE splits in Table 2 of the ACL 2023 paper.',
  static: 'paper',
  headline:
    'Mean pass@30 across Existing Tasks and New Tasks in the ACL 2023 evaluation. Each split counts equally. The authors sampled 50 completions per problem. Pass@1 uses separate decoding settings.',
  aliases: { 'PaLM 62B': 'palm-62b' },
  parts: {
    existing1: { name: 'Pass@1', unit: '%', better: 'higher', group: 'Existing tasks' },
    existing5: { name: 'Pass@5', unit: '%', better: 'higher', group: 'Existing tasks' },
    existing30: { name: 'Pass@30', unit: '%', better: 'higher', group: 'Existing tasks' },
    new1: { name: 'Pass@1', unit: '%', better: 'higher', group: 'New tasks' },
    new5: { name: 'Pass@5', unit: '%', better: 'higher', group: 'New tasks' },
    new30: { name: 'Pass@30', unit: '%', better: 'higher', group: 'New tasks' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '920c26a81950b4549efc4a9d24ce920f737a95a73a2003e2d80b48a53012c61e',
      completePaperScores(rows, { kind: 'mean', keys: ['existing30', 'new30'] }),
    );
  },
};
export default board;
