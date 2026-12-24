// Table VIII pools the refined-rule decisions across all 25,200 pairs. Table IX
// is a controlled comparison of rule wording, not another eight full-test runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2612.38322v1';
const digest = '64cef52483d08ee7f5a476568bb7ac016e070c8fcf09591d1807a792b2ef8f1b';
const aliases = {
  'Kimi-K3': 'kimi-k3',
  'Qwen3.8-Flash': 'qwen3-8-flash',
  'Qwen3.8-Max': 'qwen-3-8-max',
  'Qwen3.7-Max': 'qwen3-7-max',
  'Qwen3.8-27B': 'qwen-3-8-27b',
  'GLM-5.2': 'glm-5-2',
  'DeepSeek-V4-Pro': 'deepseek-v4-pro',
  'MiniMax-M2.5': 'minimax-m2-5',
};

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Review CRRBench Table VIII: ' + why);
}

export function crrBenchRows(article: string): LeaderboardRow[] {
  const pieces = article.split('<figure id="S4.T8"');
  check(pieces.length === 2 && pieces[1].includes('</figure>'), 'missing or repeated figure');
  const figure = pieces[1].split('</figure>')[0];
  check(text(figure).includes('Overall performance of the eight models (%).'), 'scope or units');
  const grids = tables(figure);
  check(grids.length === 1 && grids[0].length === 10, 'table dimensions');
  const [classes, columns, ...body] = grids[0].map(row => row.map(cell => cell.text));
  check(classes.join('|') === '|Risk|No risk|' && columns.join('|') === 'Model|P|R|F1|P|R|F1|Acc.', 'column order');
  return body.map(([model, ...values], i) => {
    check(model === Object.keys(aliases)[i] && values.length === 7, 'model or row width at ' + (i + 1));
    check(values.every(x => /^\d{1,3}\.\d{2}$/.test(x) && Number(x) <= 100), 'invalid percentage for ' + model);
    const [precision, recall, score, noRiskPrecision, noRiskRecall, noRiskF1, accuracy] = values.map(Number);
    const setting = model === 'Kimi-K3' ? 'low reasoning effort, temperature 1'
      : model === 'MiniMax-M2.5' ? 'thinking enabled' : 'default settings';
    return { model, score, setting: 'Refined rules · ' + setting, link: feed + '#S4.T8', preserveSourceNumbers: true,
      metrics: { precision, recall, noRiskPrecision, noRiskRecall, noRiskF1, accuracy } };
  });
}

const board: Leaderboard = {
  benchmark: 'crrbench', static: 'paper', aliases, aliasesOnly: true,
  url: 'https://arxiv.org/abs/2612.38322v1', feed,
  terms: 'Li et al. report the eight model results in Table VIII of CRRBench.',
  headline: 'The authors pool all 25,200 contract and rule pairs to calculate risk F1. Four evaluated models helped screen the contracts.',
  stats: {
    precision: { name: 'Risk precision', unit: '%', better: 'higher' },
    recall: { name: 'Risk recall', unit: '%', better: 'higher' },
    noRiskPrecision: { name: 'No risk precision', unit: '%', better: 'higher' },
    noRiskRecall: { name: 'No risk recall', unit: '%', better: 'higher' },
    noRiskF1: { name: 'No risk F1', unit: '%', better: 'higher' },
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return crrBenchRows(await checkedArticle(feed, digest));
  },
};

export default board;
