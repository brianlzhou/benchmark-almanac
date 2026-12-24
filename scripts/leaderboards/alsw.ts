import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const feed = 'https://arxiv.org/html/2612.38889v1';
const digest = 'f7174f1ff2ba69ad5ce4d551512de7afcfc4525cf086a5ae742f9328f18a10e4';

// Section 4 expands the abbreviated names in Tables 2 and B4 to B7.
const models = new Map([
  ['DeepSeek', 'DeepSeek-V4.1-Flash'], ['Muse', 'Muse-Spark-1.3-Contributor'],
  ['MiMo', 'MiMo-V2.6-Flash'], ['GLM', 'GLM-5.3-Flash'], ['Qwen', 'Qwen3.8-Flash'],
  ['HY3', 'HY3'], ['MiniMax', 'MiniMax-M3'],
]);
const levels = ['L1', 'L2', 'L3', 'L4'];
const categories = ['Mathematics', 'Logic', 'Science', 'Algorithms', 'Question answering'];
const subjects = ['math', 'logic', 'science', 'algorithms', 'qa'];

function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Review ALSW ' + detail);
}

function records(article: string, anchor: string, columns: string[]) {
  const [header, ...body] = exactPaperGrid(article, anchor);
  check(header?.join('|') === ['Model', ...columns].join('|') && body.length === models.size, anchor);
  const links = [...article.split('<figure id="' + anchor + '"')[1].split('</figure>')[0].matchAll(/<tr id="([^"]+)"/g)];
  check(links.length === body.length + 1 && links.every(([_, id], i) => id === anchor + '.2.' + (i + 1)), anchor + ' links');
  const rows = new Map<string, { cells: string[]; link: string }>();
  for (const [i, [key, ...cells]] of body.entries()) {
    check(models.has(key) && !rows.has(key) && cells.length === columns.length, anchor + ' models');
    rows.set(key, { cells, link: feed + '#' + links[i + 1][1] });
  }
  return rows;
}

function points(s: string) {
  check(/^\d{1,3}\.\d{2}$/.test(s) && Number(s) <= 100, 'score');
  return Number(s);
}

function delta(s: string) {
  check(/^[+-]?\d{1,3}\.\d{2}$/.test(s) && Math.abs(Number(s)) <= 100, 'difference');
  return Number(s);
}

function ranked(s: string) {
  const m = /^(\d+\.\d{3}) \(([1-7])\)$/.exec(s);
  check(m, 'call efficiency');
  return [Number(m[1]), Number(m[2])];
}

export function alswRows(article: string): LeaderboardRow[] {
  const overall = records(article, 'S5.T2', [
    'QScore\\times100 (95% CI)', 'Acc a', 'Acc 0', 'Tok Infl.', 'Tool Infl.', 'TOU', 'TP (rank)', 'TE (rank)',
  ]);
  const level = records(article, 'A2.T4', levels);
  const gains = records(article, 'A2.T5', categories);
  const category = records(article, 'A2.T6', categories);
  const paired = records(article, 'A2.T7', ['QScore', 'QScore 0', '\\Delta (95% CI)', ...levels.map(x => '\\Delta ' + x)]);
  const rows: LeaderboardRow[] = [];
  for (const [key, { cells, link }] of overall) {
    const model = models.get(key)!;
    const [result, enabled, disabled, tokens, tools, overuse, productivity, efficiency] = cells;
    const m = /^(\S+) \((\S+)–(\S+)\)$/.exec(result);
    check(m, 'QScore interval');
    const [score, low, high] = m.slice(1).map(points);
    check(low <= score && score <= high && score <= points(enabled), 'tool-enabled score');
    const [tp, tpRank] = ranked(productivity);
    const [te, teRank] = ranked(efficiency);
    check([tokens, tools].every(x => /^\d+\.\d{3}$/.test(x) && Number(x) >= 1), 'inflation');
    const other = paired.get(key)!;
    const [repeat, neverCall, contrast, ...changes] = other.cells;
    const noTools = points(neverCall);
    check(repeat === m[1] && noTools <= points(disabled), 'paired scores');
    // B7 uses unrounded answers. Its interval belongs to the difference, not the baseline.
    const c = /^(\S+) \((\S+) to (\S+)\)$/.exec(contrast);
    check(c, 'paired interval');
    const [gain, gainLow, gainHigh] = c.slice(1).map(delta);
    check(gainLow <= gain && gain <= gainHigh && Math.abs(score - noTools - gain) <= 0.015, 'paired difference');
    const metrics: Record<string, number> = {
      accuracy: points(enabled), tokenInflation: Number(tokens), toolInflation: Number(tools), overuse: points(overuse),
      tp, tpRank, te, teRank, gain, gainLow, gainHigh,
    };
    levels.forEach((k, i) => {
      metrics[k] = points(level.get(key)!.cells[i]);
      metrics[k + 'Gain'] = delta(changes[i]);
    });
    subjects.forEach((k, i) => {
      metrics[k] = points(category.get(key)!.cells[i]);
      metrics[k + 'AccuracyGain'] = delta(gains.get(key)!.cells[i]);
    });
    rows.push({ model, setting: 'Python and web search', score, low, high, link, trials: 1, metrics });
    rows.push({
      model, setting: 'Tools disabled', score: noTools, link: other.link, trials: 1,
      metrics: { accuracy: points(disabled) },
    });
  }
  return rows;
}

export default {
  benchmark: 'alsw', static: 'paper', url: feed + '#S5.T2', feed,
  terms: 'Lyu et al. publish Tables 2 and B4 to B7 in arXiv:2612.38889v1. The reader respects the arXiv crawl delay.',
  headline: 'Tables 2 and B7 report QScore × 100 on all 2,000 questions with tools enabled and disabled. Each model answers once per mode at temperature zero. The authors discount correct answers that exceed resource budgets at levels 1 to 3.',
  aliasesOnly: true,
  // The paper leaves the DeepSeek release date unspecified. Contributor is a distinct Muse variant.
  aliases: {
    'MiniMax-M3': 'minimax-m3', 'MiMo-V2.6-Flash': 'mimo-v2-6-flash', 'GLM-5.3-Flash': 'glm-5-3-flash',
    'Qwen3.8-Flash': 'qwen3-8-flash', HY3: 'tencent-hy3',
  },
  parts: {
    ...Object.fromEntries(levels.map(k => [k, { name: k, group: 'Resource level' }])),
    ...Object.fromEntries(subjects.map((k, i) => [k, { name: categories[i], group: 'Category' }])),
  },
  preserveSpreadLabels: true,
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    tokenInflation: { name: 'Token inflation', unit: 'score', better: 'lower', note: 'Geometric mean over correct answers at levels 1 to 3.' },
    toolInflation: { name: 'Tool call inflation', unit: 'score', better: 'lower', note: 'Geometric mean over correct answers at levels 1 to 3.' },
    overuse: { name: 'Tool overuse', unit: '%', better: 'lower', note: 'Share of questions answered correctly without tools that triggered a tool call when available.' },
    tp: { name: 'Tool productivity', unit: 'score', better: 'higher' },
    tpRank: { name: 'Tool productivity rank', unit: 'count', better: 'lower' },
    te: { name: 'Tool efficiency', unit: 'score', better: 'higher' },
    teRank: { name: 'Tool efficiency rank', unit: 'count', better: 'lower' },
    gain: { name: 'QScore change with tools', unit: 'score', note: 'Table B7 gives the difference before rounding and a paired 95% bootstrap interval.' },
    gainLow: { name: 'QScore change, lower bound', unit: 'score' },
    gainHigh: { name: 'QScore change, upper bound', unit: 'score' },
    ...Object.fromEntries(levels.map(k => [k + 'Gain', { name: k + ' QScore change with tools', unit: 'score' }])),
    ...Object.fromEntries(subjects.map((k, i) => [k + 'AccuracyGain', {
      name: categories[i] + ' accuracy change with tools', unit: 'score', note: 'Table B5 gives the change in percentage points.',
    }])),
  },
  async fetch() { return alswRows(await checkedArticle(feed, digest)); },
} satisfies Leaderboard;
