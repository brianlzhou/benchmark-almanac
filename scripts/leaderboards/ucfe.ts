import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

const spec: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'ucfe',
  paper: '2410.14059',
  terms:
    'Results from Table 5, Table D-1 of arXiv:2410.14059. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 5 reports overall Elo across 17 financial tasks. Each model starts at 1,000. Table 3 divides the tasks into four zero-shot and 13 few-shot tasks. Table D-1 supplies individual task ratings.',
  parts: {
    zeroShotTasks: { name: 'Zero-shot tasks', unit: 'elo', better: 'higher', group: 'Task type' },
    fewShotTasks: { name: 'Few-shot tasks', unit: 'elo', better: 'higher', group: 'Task type' },
    task1: { name: 'Analyst Simulation', unit: 'elo', better: 'higher', group: 'Task' },
    task2: { name: 'Asset Valuation Reporting', unit: 'elo', better: 'higher', group: 'Task' },
    task3: { name: 'Company Evaluation Reporting', unit: 'elo', better: 'higher', group: 'Task' },
    task4: { name: 'Corporate Operation Analysis', unit: 'elo', better: 'higher', group: 'Task' },
    task5: { name: 'Credit Risk Evaluation', unit: 'elo', better: 'higher', group: 'Task' },
    task6: { name: 'Financial Knowledge Consulting', unit: 'elo', better: 'higher', group: 'Task' },
    task7: { name: 'Financial Regulation Consulting', unit: 'elo', better: 'higher', group: 'Task' },
    task8: { name: 'Industry Report Summarization', unit: 'elo', better: 'higher', group: 'Task' },
    task9: { name: 'Insider Trading Detection', unit: 'elo', better: 'higher', group: 'Task' },
    task10: { name: 'Investment Strategy Evaluation', unit: 'elo', better: 'higher', group: 'Task' },
    task11: { name: 'Investment Strategy Optimization', unit: 'elo', better: 'higher', group: 'Task' },
    task12: { name: 'Newshare Evaluation Reporting', unit: 'elo', better: 'higher', group: 'Task' },
    task13: { name: 'Prospectus Risk Summarization', unit: 'elo', better: 'higher', group: 'Task' },
    task14: { name: 'Stock Price Prediction', unit: 'elo', better: 'higher', group: 'Task' },
    task15: { name: 'Negative Information Detection', unit: 'elo', better: 'higher', group: 'Task' },
    task16: { name: 'Financial Indicator Calculation', unit: 'elo', better: 'higher', group: 'Task' },
    task17: { name: 'Financial Text Summarization', unit: 'elo', better: 'higher', group: 'Task' },
  },
  stats: { winCount: { name: 'Wins', unit: 'count', better: 'higher' } },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: 'e85d707e8bb1fc2bafe2',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: 1,
      figureDigest: '3556b69b99c9af21c74a',
      parameterCounts: { '1': 14, '2': 7, '3': 70, '5': 8, '6': 7, '7': 70, '8': 70, '10': 14, '11': 7 },
      metrics: { zeroShotTasks: 2, fewShotTasks: 3, winCount: 4 },
      supplements: [
        {
          anchor: 'A4.T1',
          digest: 'e0d07d1b204b1c6b3f08',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          model: 0,
          metrics: {
            task1: 1,
            task2: 2,
            task3: 3,
            task4: 4,
            task5: 5,
            task6: 6,
            task7: 7,
            task8: 8,
            task9: 9,
            task10: 10,
            task11: 11,
            task12: 12,
            task13: 13,
            task14: 14,
            task15: 15,
            task16: 16,
            task17: 17,
          },
          transpose: true,
          figureDigest: 'd089425114b7cd910df8',
        },
      ],
    },
  ],
};
const board = publishedArxiv(spec);
board.fetch = async () => {
  let html = await paperHtml(board.feed);
  // Apply Table D-1’s outer anchor to its rotated figure before reading the grid.
  {
    let matched = 0;
    html = html.replace(
      /<div id="A4\.T1" class="ltx_table ltx_transformed_outer"[^>]*><div[^>]*><figure>[\s\S]*?<\/figure>/g,
      (figure: string) => {
        if (
          createHash('sha256').update(figure).digest('hex') !==
          '62a5f73cd87d08ec52d602a2baa2058ad49436bf1dc8cdaad5baef3ca058d8d2'
        )
          throw new Error('Changed rotated appendix table');
        matched++;
        return figure.replace('<figure>', '<figure id="A4.T1" class="ltx_table">');
      },
    );
    if (matched !== 1) throw new Error('Changed or repeated rotated appendix table');
  }
  return publishedRows(html, spec.blocks);
};
export default board;
