// Contra publishes rounded numbers in models and the underlying win rates in standings.
// Join by key. Both arrays also carry the actual asymmetric Elo bounds.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { designData } from '../lib/boards/frontier-design.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://contralabs.com/frontierdesign/slides';
const feed = url + '/data/fdb.js';

// The publisher dates the board update, not each run. Guard the launch cohort by its source keys.
const launch = [
  'gpt-6.3-astra', 'gpt-6.2-astra', 'gemini-helium', 'gpt-6.2-sol',
  'claude-opus-5.5', 'claude-fable-5.2', 'claude-sonnet-5.5', 'gemini-4-neon',
  'gemini-4-carbon', 'minimax-m4', 'qwen4-max', 'kimi-k3.1-pro',
  'mistral-5-flash', 'gpt-6.1-terra', 'mistral-5-nano', 'muse-wonder',
  'grok-4.7', 'tencent-hy4',
];

interface Entry {
  key: string; name: string; org: string; place: number; elo: number; eloLo: number; eloHi: number; games: number;
}
interface Model extends Entry { win: number; winLo: number; winHi: number }
interface Standing extends Entry { wins: number; rate: number; interval: number[]; ranked: boolean }
interface Grade { score: number; decks: number }

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Frontier Design Slides: invalid ' + field);
}
const count = (n: number) => Number.isSafeInteger(n) && n > 0;
const bounded = (v: number, max: number) => Number.isFinite(v) && v >= 0 && v <= max;
const percent = (fraction: number) => Number((fraction * 100).toFixed(2));

export function slidesRows(js: string): LeaderboardRow[] {
  check(js.startsWith('window.FDB_OURS={brand:{name:"Frontier Design Slides",'), 'board identity');
  const meta = designData<{ models: number; briefs: number; votes: number }>(js, 'meta', '{');
  const models = designData<Model[]>(js, 'models', '[');
  const standings = designData<Standing[]>(js, 'standings', '[');
  const scores = designData<Record<'rubric' | 'slop', Record<string, Grade>>>(js, 'scores', '{');
  check(count(meta.models) && meta.models >= 18 && meta.briefs === 25 && count(meta.votes) && meta.votes >= 3660, 'scope');
  check(Array.isArray(models) && Array.isArray(standings) && models.length === meta.models && standings.length === meta.models, 'field size');
  const byKey = new Map(standings.map(s => [s.key, s]));
  check(launch.every(key => byKey.has(key)), 'launch cohort');
  check(byKey.size === meta.models && new Set(models.map(m => m.key)).size === meta.models &&
    new Set(models.map(m => m.name)).size === meta.models, 'duplicate participant');
  check(Object.keys(scores.rubric).length === meta.models && Object.keys(scores.slop).length === meta.models, 'grade coverage');

  let wins = 0, appearances = 0;
  const places = new Set<number>();
  const rows = models.map(m => {
    const s = byKey.get(m.key);
    check(s && s.ranked === true && typeof m.name === 'string' && m.name.trim() && typeof m.key === 'string' && m.key &&
      typeof m.org === 'string' && m.org && m.name === s.name && m.org === s.org, 'identity');
    check(m.place === s.place && count(m.place) && m.place <= meta.models && !places.has(m.place), 'place');
    places.add(m.place);
    check([m.elo, m.eloLo, m.eloHi].every(Number.isFinite) && m.eloLo <= m.elo && m.elo <= m.eloHi &&
      m.elo === s.elo && m.eloLo === s.eloLo && m.eloHi === s.eloHi, 'Elo or interval');
    check(count(m.games) && s.games === m.games && m.games <= meta.votes && Number.isSafeInteger(s.wins) &&
      bounded(s.wins, m.games) && bounded(s.rate, 1) && Math.abs(s.rate - s.wins / m.games) <= 0.00005001, 'votes');
    wins += s.wins;
    appearances += m.games;
    check(Array.isArray(s.interval) && s.interval.length === 2 && s.interval.every(v => bounded(v, 1)) &&
      s.interval[0] <= s.rate && s.rate <= s.interval[1], 'win interval');
    const [winRate, winRateLow, winRateHigh] = [s.rate, ...s.interval].map(percent);
    check([s.rate, ...s.interval].every((v, i) => Math.abs(v * 100 - [winRate, winRateLow, winRateHigh][i]) < 1e-8) &&
      Math.round(winRate) === m.win && Math.round(winRateLow) === m.winLo && Math.round(winRateHigh) === m.winHi, 'win precision');
    const rubric = scores.rubric[m.key], slop = scores.slop[m.key];
    check(rubric && slop && count(rubric.decks) && rubric.decks <= meta.briefs && rubric.decks === slop.decks &&
      bounded(rubric.score, 100) && bounded(slop.score, 100), 'grades');
    return {
      model: m.name, score: m.elo, low: m.eloLo, high: m.eloHi,
      metrics: { winRate, winRateLow, winRateHigh, wins: s.wins, votes: m.games, rubric: rubric.score, percentile: slop.score, decks: rubric.decks },
    };
  });
  check(wins === meta.votes && appearances === 2 * meta.votes, 'vote totals');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'frontier-design-slides',
  url: url + '/leaderboard?view=chart',
  feed: feed + ' (window.FDB_OURS.models, standings and scores)',
  terms: 'Contra Labs allows the public board and data file in robots.txt. Contra Labs gives no separate data license. Credit goes to Contra Labs.',
  headline: 'Each blind vote on a complete deck or on content alone counts once toward Elo. Contra Labs resampled comparisons within each study 1,000 times to compute the intervals.',
  preserveSpreadLabels: 'percentage-intervals',
  measures: { winRate: 'win-rate', rubric: 'design-rubric', percentile: 'human-reference-percentile' },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    winRateLow: { name: 'Win rate, lower bound', unit: '%' },
    winRateHigh: { name: 'Win rate, upper bound', unit: '%' },
    wins: { name: 'Votes won', unit: 'count' },
    votes: { name: 'Comparisons', unit: 'count' },
    rubric: { name: 'Design rubric', unit: '%', better: 'higher', note: 'An AI grader checks each deck against 23 criteria. Contra averages the percentage of applicable checks passed per deck.' },
    percentile: { name: 'Human-reference percentile', unit: '%', better: 'lower', note: 'The average share of 181 human examples that scored lower on the Slop Detector. A lower percentile means the deck looked less AI-generated. The detector cannot establish authorship.' },
    decks: { name: 'Decks graded', unit: 'count' },
  },
  async fetch() { return slidesRows(await fetchText(feed)); },
};
export default board;
