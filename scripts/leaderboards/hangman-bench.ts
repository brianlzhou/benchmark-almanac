// Complete 100-word pilot. The authors flag one GPT-5 Nano loss as a prompt artifact.
// The other models' repeat counts and outcomes were unaffected by the example-letter nudge.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { uncertain } from '../lib/boards/arxiv-span-tables.ts';

const base = 'https://raw.githubusercontent.com/MattFisher/hangman-bench/HEAD/';
const columns = 'model games win_rate guesses_emitted guesses_scored repeat_rate invalid_rate dominated_rate suboptimal_rate mean_hit_prob_regret mean_wrong_guesses mean_oracle_wrong mean_excess_wrong';
const gameRates = ['dominated_rate (per-game)', 'suboptimal_rate (per-game)', 'hit_prob_regret (per-game)', 'excess_wrong_guesses'];
const ids = ['gameDominated', 'gameSuboptimal', 'gameRegret', 'excessWrong'];

function rate(s: string) {
  if (!/^(?:0\.\d{1,4}|1\.0+)$/.test(s)) throw new Error('Invalid Hangman rate');
  return Math.round(+s * 10000) / 100;
}
const board: Leaderboard = {
  benchmark: 'hangman-bench',
  url: 'https://github.com/MattFisher/hangman-bench/blob/HEAD/RESEARCH_NOTES.md#result-run-2026-08-07',
  feed: base + 'analysis/pilot_summary.tsv',
  static: 'paper',
  terms: 'The Hangman Bench repository publishes its pilot results, scoring details and validation notes.',
  headline: 'Win rate across all 100 words using the original continuation prompt. The authors identified a prompt artifact in the GPT-5 Nano run, which this table excludes.',
  reference: ['Inspect AI 0.3.132'],
  parts: {
    veryEasy: { name: 'Very easy', group: 'Original difficulty labels' },
    medium: { name: 'Medium', group: 'Original difficulty labels' },
    hard: { name: 'Hard', group: 'Original difficulty labels' },
    veryHard: { name: 'Very hard', group: 'Original difficulty labels' },
  },
  stats: {
    games: { name: 'Games', unit: 'count' },
    guessesEmitted: { name: 'Guesses emitted', unit: 'count' },
    guessesScored: { name: 'Guesses scored', unit: 'count' },
    repeat: { name: 'Repeated letters across guesses', unit: '%', better: 'lower' },
    invalid: { name: 'Invalid guesses', unit: '%', better: 'lower' },
    dominated: { name: 'Dominated guesses', unit: '%', better: 'lower', note: 'Fresh letters that occur in no remaining dictionary candidate.' },
    suboptimal: { name: 'Suboptimal guesses', unit: '%', better: 'lower' },
    regret: { name: 'Mean hit probability regret per game (TSV)', unit: 'score', better: 'lower',
      note: 'The pilot script averages each game’s mean regret. The notes report the same statistic at lower precision with its standard error.' },
    wrong: { name: 'Mean wrong guesses per game', unit: 'count', better: 'lower' },
    oracleWrong: { name: 'Greedy solver mean wrong guesses', unit: 'count' },
    excessWrong: { name: 'Mean excess wrong guesses per game', unit: 'count', better: 'lower' },
    excessWrongSe: { name: 'Standard error of excess wrong guesses', unit: 'count' },
    gameDominated: { name: 'Mean dominated rate per game', unit: '%', better: 'lower' },
    gameDominatedSe: { name: 'Standard error of the dominated rate per game', unit: '%' },
    gameSuboptimal: { name: 'Mean suboptimal rate per game', unit: '%', better: 'lower' },
    gameSuboptimalSe: { name: 'Standard error of the suboptimal rate per game', unit: '%' },
    gameRegret: { name: 'Mean hit probability regret per game (research notes)', unit: 'score', better: 'lower' },
    gameRegretSe: { name: 'Standard error of hit probability regret per game', unit: 'score' },
  },
  async fetch() {
    const [tsv, notes] = await Promise.all([fetchText(this.feed), fetchText(base + 'RESEARCH_NOTES.md')]);
    const [header, ...body] = tsv.trim().split(/\r?\n/);
    const pilot = notes.split('### Result (run 2026-08-07)')[1]?.split('## 4.')[0] ?? '';
    if (header !== columns.split(' ').join('\t') || body.length !== 3 || !pilot.includes('commit 68493ba, inspect-ai 0.3.132') ||
        !pilot.includes('All completed 100/100') || !pilot.includes('one artifact-contested loss')) {
      throw new Error('Changed Hangman pilot');
    }
    const [table] = markdownTables(pilot);
    const models = new Set<string>();
    const difficulty = pilot.match(/v_easy (0\.\d+), medium (0\.\d+), hard (0\.\d+), v_hard (0\.\d+)/);
    if (!difficulty || table?.[0]?.join('|') !== 'metric|gpt-4o|gpt-5-nano|claude-sonnet-5|optimal|frequency') {
      throw new Error('Changed Hangman research notes');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of body) {
      const cells = line.split('\t');
      const [providerName, games, win, emitted, scored, repeat, invalid, dominated, suboptimal, regret, wrong, oracle, excess] = cells;
      const label = providerName.split('/')[1];
      const col = table[0].indexOf(label);
      if (models.has(label) || !['openai/gpt-4o', 'openai/gpt-5-nano', 'anthropic/claude-sonnet-5'].includes(providerName) ||
          cells.length !== 13 || games !== '100' || !cells.slice(1).every(x => /^\d+(?:\.\d+)?$/.test(x)) ||
          col < 1 || col > 3 || +table[1][col] !== +win) throw new Error('Inconsistent Hangman summary');
      models.add(label);
      if (label === 'gpt-5-nano') continue;
      const metrics: Record<string, number> = {
        games: +games, guessesEmitted: +emitted, guessesScored: +scored,
        repeat: rate(repeat), invalid: rate(invalid), dominated: rate(dominated), suboptimal: rate(suboptimal),
        regret: +regret, wrong: +wrong, oracleWrong: +oracle, excessWrong: +excess,
      };
      gameRates.forEach((name, i) => {
        const value = table.find(t => t[0] === name)?.[col].match(/^\+?(\d+\.\d+) ± (\d+\.\d+)$/);
        if (!value || (i === 3 && +value[1] !== +excess) || (i === 2 && Math.abs(+value[1] - +regret) > 0.000501)) {
          throw new Error('Missing or inconsistent Hangman game metric');
        }
        metrics[ids[i]] = i < 2 ? rate(value[1]) : +value[1];
        metrics[ids[i] + 'Se'] = i < 2 ? rate(value[2]) : +value[2];
      });
      if (label === 'gpt-4o') {
        ['veryEasy', 'medium', 'hard', 'veryHard'].forEach((k, n) => { metrics[k] = rate(difficulty[n + 1]); });
      }
      rows.push({ model: uncertain(label), score: rate(win), date: '2026-08-07', harness: 'Inspect AI 0.3.132',
        setting: '100 words, default rules, original prompt, commit 68493ba', trials: 1, metrics });
    }
    if (new Set(rows.map(r => r.model)).size !== 2) throw new Error('Incomplete Hangman pilot');
    return rows;
  },
};
export default board;
