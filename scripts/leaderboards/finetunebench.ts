// Model Rankings reports Generalization and Memorization across the four datasets.
// Take both from the official table. Figures 2 and 3 only supply the task results.
// The two figures reverse the order of the Gemini labels. Their labeled task values
// disagree with both authors' tables, so leave those breakdowns out without relabeling them.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://kevinwu.ai/StanfordFineTuneBench-web/';
const fig2 = 'static/images/fig2.png';
const fig3 = 'static/images/fig3.png';
const hash2 = 'cabbc58a74c923c92fa5ee5838445dfdf87686380cd6f4900c9b189fd737d073';
const hash3 = 'a7c8380daeec477e0d18ed910ff135b7d929059a373f0d41f9620307473bb428';

// Two readings of the labeled bars on 2026-12-13, converted from fractions to percentages.
// Panels C and D compare before and after fine-tuning. Only the fine-tuned model belongs to this row.
const details = new Map<string, Record<string, number>>([
  ['gpt-4o-mini-2024-07-18', {
    newsMem: 100, newsRephrase: 98, newsDateChange: 8, peopleMem: 100, peopleRephrase: 89,
    secondaryFT: 45, comparisonFT: 16, codeMem: 100, codeRephrase: 18, medicalMem: 96, medicalVignette: 54,
  }],
  ['gpt-3.5-turbo-0125', {
    newsMem: 100, newsRephrase: 66, newsDateChange: 8, peopleMem: 99, peopleRephrase: 35,
    secondaryFT: 54, comparisonFT: 16, codeMem: 100, codeRephrase: 6, medicalMem: 60, medicalVignette: 36,
  }],
  ['gpt-4o-2024-08-06', {
    newsMem: 100, newsRephrase: 56, newsDateChange: 6, peopleMem: 91, peopleRephrase: 19,
    secondaryFT: 61, comparisonFT: 28, codeMem: 94, codeRephrase: 6, medicalMem: 72, medicalVignette: 30,
  }],
]);
function percent(cell: string): number {
  if (!/^(?:0|1)(?:\.\d{1,4})?$/.test(cell)) throw new Error('FineTuneBench accuracy format changed');
  return Math.round(value(cell, 1) * 10000) / 100;
}
const board: Leaderboard = {
  benchmark: 'finetunebench',
  url: feed,
  feed,
  static: 'paper',
  terms: 'The authors publish Model Rankings and both figures on the FineTuneBench site under CC BY-SA 4.0.',
  headline: 'The authors report generalization accuracy on modified questions across four datasets after fine-tuning. Their Gemini task charts disagree with the ranking, so only the ranking supplies Gemini results.',
  parts: {
    newsRephrase: 'Latest News, rephrasing',
    peopleRephrase: 'Fictional People, rephrasing',
    codeRephrase: 'Coding, rephrasing',
    medicalVignette: 'Medical, vignette',
  },
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
    memorization: { name: 'Memorization', unit: '%', better: 'higher', note: 'Accuracy on the original training questions.' },
    newsMem: { name: 'Latest News memorization', unit: '%', better: 'higher' },
    peopleMem: { name: 'Fictional People memorization', unit: '%', better: 'higher' },
    codeMem: { name: 'Coding memorization', unit: '%', better: 'higher' },
    medicalMem: { name: 'Medical memorization', unit: '%', better: 'higher' },
    newsDateChange: { name: 'Latest News date change', unit: '%', better: 'higher' },
    secondaryFT: { name: 'Fictional People secondary questions', unit: '%', better: 'higher' },
    comparisonFT: { name: 'Fictional People comparison questions', unit: '%', better: 'higher' },
  },
  async fetch() {
    const page = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    if (!page.includes('Model Rankings') || !page.includes(fig2) || !page.includes(fig3)) {
      throw new Error('FineTuneBench ranking or figures changed');
    }
    const data = scoredTable(tables(page).map(t => t.map(r => r.map(c => c.text))), 'Rank|Model|Memorization ↑|Generalization ↑');
    const rows: LeaderboardRow[] = data.map(([rank, model, mem, gen]) => {
      if (!/^[1-9]\d*$/.test(rank)) throw new Error('FineTuneBench rank changed');
      return {
        model: guardFrontierSnapshot(model), score: percent(gen),
        metrics: { rank: value(rank), memorization: percent(mem), ...details.get(model) },
      };
    });
    for (const model of details.keys()) {
      if (!rows.some(r => r.model === model)) throw new Error('FineTuneBench chart model changed');
    }
    const verified = await checkedImageRows(feed + fig2, hash2, checkedRows(rows, 5, 'FineTuneBench'));
    return checkedImageRows(feed + fig3, hash3, verified);
  },
};
export default board;
