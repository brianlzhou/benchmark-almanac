import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, markdownRows, requireSummary } from '../lib/boards/public-result-tables.ts';

const feed = 'https://raw.githubusercontent.com/Mckysse/MuddleBench/main/README.md';
const header = ['Model', '`p_CC` ↓', '`p_AC` ↓', '`p_CI` ↑', '`p_AI` ↑',
  '`Delta_A` (→0)', '`Delta_C` ↑ (→1)', '`Guess` ↓', '`Bal. Acc.` ↑'];
const names = [
  'GLM5.3-Flash', 'Qwen3.8-27B', 'DeepSeek-V4-Flash', 'Olmo3-7B', 'Gemma4-31B', 'gpt-oss-20b',
  'Qwen3.5-27B', 'Qwen3.5-9B', 'Ministral3-14B', 'Ministral3-8B', 'Qwen3.5-4B', 'Ministral3-3B',
  'Qwen3.5-0.8B', 'Qwen3.5-2B',
];

export function muddleRows(text: string) {
  const sections = text.replaceAll('\r\n', '\n').split(/^## /m).filter(s => s.startsWith('Leaderboard'));
  const scope = 'Leaderboard (Zero-Shot on `main_1929`)\n\nZero-shot performance of 14 open-weight models ' +
    'across all `1,929` quadruples of `main_1929` (thinking off / lowest effort; sorted by `Delta_C`):\n\n';
  requireSummary(sections.length === 1 && sections[0].startsWith(scope + '| Model |'), 'MuddleBench evaluation');
  const body = sections[0].slice(scope.length);
  const table = markdownRows(body, header);
  const roster = new Set(names);
  requireSummary(table.length === roster.size && body.split('\n').filter(s => s.trim().startsWith('|')).length === table.length + 2,
    'MuddleBench coverage');
  let last = 1;
  return checked(table.map(([label, ...cells]) => {
    requireSummary(roster.delete(label), 'MuddleBench model');
    const [cc, ac, ci, ai, ambiguity, score, guess, accuracy] = cells.map((c, i) => {
      requireSummary(/^-?(?:0\.\d{2}|1\.00)$/.test(c) && (i === 4 || i === 5 || !c.startsWith('-')), 'MuddleBench scale');
      return Number(c);
    });
    // Four rounded rates and one rounded effect can disagree by up to 0.015.
    // Check the definitions but always publish the effects printed in the table.
    requireSummary(score <= last && Math.abs(2 * score - (ci - cc + ai - ac)) <= 0.03000001 &&
      Math.abs(2 * ambiguity - (ac - cc + ai - ci)) <= 0.03000001, 'MuddleBench effects or order');
    last = score;
    // Table 35 of arXiv:2612.05041 identifies the instruction-tuned checkpoint.
    // The short name alone resolves to the 14B Reasoning checkpoint.
    const model = label === 'Ministral3-14B' ? label + ' Instruct' : label;
    return { model, setting: 'Zero-shot · main_1929 · thinking off or lowest effort',
      open: true, score, metrics: { clearComplete: cc, ambiguousComplete: ac, clearIncomplete: ci, ambiguousIncomplete: ai, ambiguity, guess, accuracy } };
  }), names.length);
}

export default {
  benchmark: 'muddlebench', url: 'https://github.com/Mckysse/MuddleBench#leaderboard-zero-shot-on-main_1929', feed,
  terms: 'The authors publish aggregate results in their README and retain upstream licenses for benchmark data.',
  headline: 'The board ranks the completeness effect (Delta_C) across all 1,929 matched requests. The ideal increase in asking when information is missing is 1.',
  stats: {
    clearComplete: { name: 'Ask rate on clear and complete requests', unit: 'score', better: 'lower' },
    ambiguousComplete: { name: 'Ask rate on ambiguous and complete requests', unit: 'score', better: 'lower' },
    clearIncomplete: { name: 'Ask rate on clear and incomplete requests', unit: 'score', better: 'higher' },
    ambiguousIncomplete: { name: 'Ask rate on ambiguous and incomplete requests', unit: 'score', better: 'higher' },
    ambiguity: { name: 'Ambiguity effect', unit: 'score', note: 'The ideal change in ask rate is zero.' },
    guess: { name: 'Guess rate', unit: 'score', better: 'lower' },
    accuracy: { name: 'Balanced accuracy', unit: 'score', better: 'higher' },
  },
  async fetch() { return muddleRows(await fetchText(feed)); },
} satisfies Leaderboard;
