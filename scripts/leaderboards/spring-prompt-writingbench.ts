import type { Leaderboard } from './types.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
import { check, download, row, source, stats, type Fields } from '../lib/boards/spring-prompt.ts';

export const fields: Fields = {
  ready_rate: ['score', 'ready to send', '% of answers', 'higher', 'range'],
  ready_rate_fix: ['readyFix', 'ready to send, with the fix prompt', '% of answers', 'higher', 'range'],
  human_rate: ['humanRate', 'sounds human', '% of answers', 'higher', 'range'],
  human_rate_fix: ['humanFix', 'sounds human, with the fix prompt', '% of answers', 'higher', 'range'],
  right_rate: ['rightRate', 'right', '% of answers', 'higher', 'range'],
  right_rate_fix: ['rightFix', 'right, with the fix prompt', '% of answers', 'higher', 'range'],
  facts_rate: ['factsRate', 'facts kept', '% of answers', 'higher', 'range'],
  fix_effect: ['fixEffect', 'fix prompt effect on sounding human', 'percentage points', 'higher'],
  bundle_ai: ['bundleAi', 'AI score of four answers together', '% AI', 'lower'],
  bundle_ai_fix: ['bundleAiFix', 'AI score of four answers together, with the fix prompt', '% AI', 'lower'],
  ai_score: ['aiScore', 'mean AI score', '% AI', 'lower'],
  desklib_human_rate: ['secondDetectorHuman', 'sounds human to a second detector', '% of answers', 'higher', 'range'],
  cost_per_answer: ['cost', 'cost per answer', 'US dollars per answer', 'lower'],
  seconds_per_answer: ['seconds', 'seconds per answer', 'seconds', 'lower'],
  tokens_per_answer: ['tokens', 'output tokens per answer', 'tokens', 'lower'],
  'fail.brief': ['missedBrief', 'missed the brief', '% of answers', 'lower'],
  'fail.facts': ['factsError', 'dropped or invented facts', '% of answers', 'lower'],
  'fail.length_format': ['formatError', 'wrong length or format', '% of answers', 'lower'],
  'fail.no_tells': ['aiTells', 'ai tells', '% of answers', 'lower'],
  'fail.tone': ['wrongTone', 'wrong tone', '% of answers', 'lower'],
  'fail.human': ['readsAsAi', 'reads as ai', '% of answers', 'lower'],
};

const schema = { '': { title: 'WritingBench', fields } };
const board: Leaderboard = {
  ...source('writingbench'),
  preserveSpreadLabels: 'percentage-intervals',
  stats: {
    ...stats(fields),
    fixEffect: { name: 'Effect of the fix prompt', unit: 'score', better: 'higher',
      note: 'Change in the share of answers that sound human, in percentage points.' },
    aiTells: { name: 'AI tells', unit: '%', better: 'lower' },
    readsAsAi: { name: 'Reads as AI', unit: '%', better: 'lower' },
  },
  async fetch() {
    const { scopes } = await download(board, 'writingbench', schema,
      'The headline gives the share of answers ready to send under the plain prompt. The fix prompt has separate results.');
    // The HTML column "With the fix prompt" refers to sounding human. Ready to send is another measure.
    const rows = scopes[''].groups.map(g => ({ ...row(g), model: guardAmbiguousModel(g.label, g.date) }));
    check(rows.length >= 18 && new Set(rows.map(r => r.model)).size === rows.length, 'WritingBench model coverage');
    return rows;
  },
};
export default board;
