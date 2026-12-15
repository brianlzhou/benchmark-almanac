import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'wikimixqa',
  paper: '2506.15594',
  terms:
    'Results from Table 1, Table 2, Table 3 of arXiv:2506.15594. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 compares accuracy with no evidence, the relevant context, and Wikipedia documents. The topic and question type breakdowns use the oracle setting.',
  parts: {
    history: { name: 'History' },
    politics: { name: 'Politics' },
    geography: { name: 'Geography' },
    sports: { name: 'Sports' },
    science: { name: 'Science' },
    economy: { name: 'Economy' },
    wikimedia: { name: 'Wikimedia' },
    twoCharts: { name: 'Two charts' },
    twoTables: { name: 'Two tables' },
    oneChartAndOneTable: { name: 'One chart and one table' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '21c7adf9a2d46d689419',
      rows: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 2,
      figureDigest: '5d0e9fd989c9b56b86f3',
      setting: 'Oracle',
      supplements: [
        {
          anchor: 'S4.T2',
          digest: '54fc626b6a1930b224b7',
          rows: [1, 3, 2, 4, 5, 7, 8, 9, 10, 11, 12],
          model: 0,
          metrics: { history: 1, politics: 2, geography: 3, sports: 4, science: 5, economy: 6, wikimedia: 7 },
          figureDigest: 'ff0dc09e2649a77fdbe8',
        },
        {
          anchor: 'S4.T3',
          digest: '04ddb356de99086022c6',
          rows: [1, 3, 2, 4, 5, 7, 8, 9, 10, 11, 12],
          model: 0,
          metrics: { twoCharts: 1, twoTables: 2, oneChartAndOneTable: 3 },
          figureDigest: '751922385eb45c32ff66',
        },
      ],
    },
    {
      anchor: 'S4.T1',
      digest: '21c7adf9a2d46d689419',
      rows: [6],
      model: 0,
      score: 2,
      figureDigest: '5d0e9fd989c9b56b86f3',
      setting: 'Oracle',
      supplements: [
        {
          anchor: 'S4.T2',
          digest: '54fc626b6a1930b224b7',
          rows: [6],
          model: 0,
          metrics: { history: 1, politics: 2, geography: 3, sports: 4, science: 5, economy: 6, wikimedia: 7 },
          figureDigest: 'ff0dc09e2649a77fdbe8',
        },
      ],
    },
    {
      anchor: 'S4.T1',
      digest: '21c7adf9a2d46d689419',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 1,
      figureDigest: '5d0e9fd989c9b56b86f3',
      setting: 'Blind',
    },
    {
      anchor: 'S4.T1',
      digest: '21c7adf9a2d46d689419',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 3,
      figureDigest: '5d0e9fd989c9b56b86f3',
      setting: 'Wikidoc',
    },
  ],
});
