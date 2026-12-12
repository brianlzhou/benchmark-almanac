// Clash Royale Bench (Markov): eight decision models play 56 round-robin Clash Royale matches in a simulator, each
// answering four typed questions about the same board summary on a 250 ms reaction clock. Read from the page's
// Markdown version: the Bradley-Terry Elo with its 95% bootstrap interval, the win-loss record, the crown
// difference, the cost of one match, the API latency, the mean elixir held when a card is played, and the record on
// each of the two mirror decks. The human baseline row is a person, so the sync leaves it out.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://www.markovstudios.com/research/clash-royale-bench';
const MD = `${PAGE}.md`;
/** Models in the launch table. Fewer means the page changed shape. */
const N = 8;

/** The rows of the Markdown table whose header starts with `head`, as cell arrays (header and rule left out). */
function table(md: string, head: string): string[][] {
  const lines = md.split('\n');
  const at = lines.findIndex((l) => l.startsWith(head));
  if (at < 0) throw new Error(`Clash Royale Bench: table "${head}" missing`);
  const out: string[][] = [];
  for (const l of lines.slice(at + 2)) {
    if (!l.startsWith('|')) break;
    out.push(l.split('|').slice(1, -1).map((c) => c.trim()));
  }
  return out;
}
/** "$0.0218", "747 ms", "7.29e", "78.6%", "+10" and "-12" as numbers. */
const num = (s: string) => Number(s.replace(/[$,%\s]|ms$|e$/g, '').replace(/^\+/, ''));
/** "11–3" as [wins, losses]. The page writes an en dash. */
function record(s: string): [number, number] | undefined {
  const m = s.match(/^(\d+)\s*[–-]\s*(\d+)$/);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}
/** Win rate over a deck's games, to one decimal like the page's own Win % column. */
const rate = ([w, l]: [number, number]) => Math.round((w / (w + l)) * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'clash-royale-bench',
  url: PAGE,
  feed: `${MD} (Results table, Hog 2.6 W-L, Starter W-L)`,
  terms: 'robots.txt allows all pages, and the site publishes a Markdown copy of each page for language models and agents. Markov states no data license. Results are credited to Markov.',
  // the table shortens three makers' names, and Liquid's name carries its maker
  aliases: {
    'Liquid d1.3 Ultra': 'd1-3-ultra',
    'Cloudflare Clef': 'clef',
    'MS Decision 1.1': 'microsoft-decision-1-1',
    'Typesafe Jev 1.14': 'jev-1-14-0',
    'PPLX Decider v1.2': 'pplx-decider-v1-2',
  },
  parts: {
    hog26: { name: 'Hog 2.6', group: 'Deck', unit: '%', note: 'Win rate over the seven mirror matches on the fast cycle deck, from the W-L record the report gives.' },
    classicStarter: { name: 'Classic Starter', group: 'Deck', unit: '%', note: 'Win rate over the seven mirror matches on the slower Giant beatdown deck, from the W-L record the report gives.' },
  },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher', note: 'Share of the 14 round-robin matches won.' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    crownDiff: { name: 'Crown difference', unit: 'count', better: 'higher', note: 'Crowns taken minus crowns lost over the round robin.' },
    latency: { name: 'API latency', unit: 'seconds', better: 'lower', note: 'Real response time of the API. Matches run on an equal 250 ms clock, so latency does not change play.' },
    playElixir: { name: 'Mean elixir at play', unit: 'count', note: 'Average elixir a model holds when it chooses to play a card.' },
  },
  chart: {
    title: 'Bradley-Terry Elo vs. cost per match',
    x: { key: 'cost', label: 'API cost per match', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Bradley-Terry Elo', unit: 'Elo', better: 'higher' },
    note: 'Elo against the API cost of one match on a log scale, matching the cost chart in the Clash Royale Bench report.',
  },
  async fetch() {
    const md = await fetchText(MD);
    const date = md.match(/Benchmark · (\d{1,2}) (\w{3}) (\d{4})/);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (!date || !months.includes(date[2])) throw new Error('Clash Royale Bench: the report date is missing');
    const day = `${date[3]}-${String(months.indexOf(date[2]) + 1).padStart(2, '0')}-${date[1].padStart(2, '0')}`;
    const hog = new Map(table(md, '| Entrant | Hog 2.6 W-L').map((r) => [r[0], record(r[1])]));
    const starter = new Map(table(md, '| Entrant | Starter W-L').map((r) => [r[0], record(r[1])]));
    const rows: LeaderboardRow[] = [];
    for (const [name, elo, ci, wl, win, crowns, cost, ms, elixir] of table(md, '| Entrant | Elo | 95% CI')) {
      const games = record(wl);
      // the human baseline has no round-robin record: the sync drops it by name, and it has nothing to read here
      if (!games) continue;
      const interval = ci.match(/^(\d+)\s*[–-]\s*(\d+)$/);
      const h = hog.get(name), s = starter.get(name);
      if (!interval || !h || !s) throw new Error(`Clash Royale Bench: ${name} is missing its interval or a deck record`);
      if (h[0] + s[0] !== games[0] || h[1] + s[1] !== games[1]) throw new Error(`Clash Royale Bench: ${name}'s deck records do not add up to ${wl}`);
      rows.push({
        model: name,
        score: num(elo),
        date: day,
        trials: games[0] + games[1],
        low: Number(interval[1]),
        high: Number(interval[2]),
        cost: num(cost),
        metrics: {
          winRate: num(win),
          wins: games[0],
          losses: games[1],
          crownDiff: num(crowns),
          latency: num(ms) / 1000,
          playElixir: num(elixir),
          hog26: rate(h),
          classicStarter: rate(s),
        },
      });
    }
    if (rows.length < N || rows.some((r) => !Number.isFinite(r.score) || !Number.isFinite(r.cost) || Object.values(r.metrics ?? {}).some((v) => !Number.isFinite(v))))
      throw new Error(`Clash Royale Bench: read ${rows.length} complete rows, expected at least ${N}`);
    return rows;
  },
};
export default board;
