import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r2-tables.ts';
import { byColumn, decimal, projectRows, projectTable, type Header } from '../lib/boards/project-results.ts';

const feed = 'https://thunlp-mt.github.io/CODIS/';
const categories = [
  ['location', 'Location and orientation'], ['temporal', 'Temporal'], ['cultural', 'Cultural'],
  ['attributes', 'Attributes'], ['relationships', 'Relationships'],
];
const header: Header = [
  [['Model', 1, 2], ['Loc & Ori', 2], ['Temporal', 2], ['Cultural', 2], ['Attributes', 2], ['Relationships', 2], ['Overall', 2]],
  Array(6).fill(['$ \\mathrm{Acc}_p $', '$ \\mathrm{Acc}_q $']).flat(),
];

const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  questionAcc: { name: 'Overall question accuracy (Acc_q)', unit: '%', better: 'higher' },
  gpt4Pair: { name: 'Overall pair accuracy · GPT-4', unit: '%', better: 'higher' },
  gpt4Question: { name: 'Overall question accuracy · GPT-4', unit: '%', better: 'higher' },
};
const humanKeys: string[] = [];
const gptKeys: string[] = [];
for (const [key, label] of categories) {
  for (const [suffix, metric] of [['Pair', 'Pair accuracy'], ['Question', 'Question accuracy']]) {
    const base = key + suffix;
    humanKeys.push(base);
    gptKeys.push(base + 'GPT4');
    parts[base] = { name: label, group: metric + ' · human' };
    parts[base + 'GPT4'] = { name: label, group: metric + ' · GPT-4' };
  }
}
gptKeys.push('gpt4Pair', 'gpt4Question');

export default {
  benchmark: 'codis',
  url: feed + '#leaderboard',
  feed,
  terms: 'The CODIS authors publish human and GPT-4 evaluations on their project leaderboard (arXiv:2402.13607).',
  headline: 'Human graders give credit for a pair only when the model answers both questions correctly. Separate columns show individual question accuracy and the GPT-4 grades.',
  parts,
  stats,
  async fetch() {
    // The authors pad single-digit numbers with an invisible zero. Visible zeros are scores.
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<span style="visibility: hidden">0<\/span>(?=\d\.\d)/g, '');
    const buttons = [...html.matchAll(/<button\b[^>]*>\s*<b\b[^>]*>(Human|GPT-4) Evaluation<\/b>\s*<\/button>/g)];
    if (buttons.length !== 2 || buttons[0][1] !== 'Human' || buttons[1][1] !== 'GPT-4') {
      throw new Error('Expected CODIS human and GPT-4 evaluation sections');
    }
    const human = projectTable(html.slice(buttons[0].index, buttons[1].index), { header, width: 13, min: 15 });
    const gpt = projectTable(html.slice(buttons[1].index), { header, width: 13, min: 14 });
    const auto = new Map(gpt.map((r) => [r[0], byColumn(r, gptKeys, 1)]));
    if (auto.size !== gpt.length || human.filter((r) => r[0] === 'Human').length !== 1 || human.length !== 1 + auto.size) {
      throw new Error('CODIS comparison sets changed');
    }
    return projectRows(human.filter((r) => r[0] !== 'Human'), (r) => {
      const second = auto.get(r[0]);
      if (!second) throw new Error('Unmatched CODIS evaluation');
      return {
        model: guardSnapshot(r[0]), score: decimal(r[11]),
        metrics: { questionAcc: decimal(r[12]), ...byColumn(r, humanKeys, 1), ...second },
      };
    });
  },
} satisfies Leaderboard;
