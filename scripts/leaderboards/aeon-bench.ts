// Aeon's main page publishes the unrounded values in Next Flight. Its Bench
// component keeps the first provider route for each (name, access) and reranks.
// The 65 public scorecards independently corroborate this projection.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, nextFlight, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://www.aeon.fun/security';
const protocol = feed + '/bench/minimax-m4';
type Entry = {
  rank: number; id: string; name: string; lab: string; provider: string; access: string | null; tier: string;
  score: number; lo: number; hi: number; attempted: number; proofOnly: number; proofRank: number; lowN: boolean;
  bugs: number | null; bugsOf: number | null; rare: number; falseAlarms: number; refusals: number;
  costPerBug: number | null; minutes: number; spent: number | null;
};
type Snapshot = { snapshot: string; routes: number; tiers: number; rows: Entry[] };
const board: Leaderboard = {
  benchmark: 'aeon-bench', feed, url: feed + '#model-bench',
  terms: 'Aeon publishes its public leaderboard data and describes the scoring protocol on each public result page.',
  headline: 'Aeon score across 57 targets with two trials per target. Each refusal scores zero. Aeon shows one provider route per model and access type.',
  stats: {
    position: { name: 'Position in the model list', unit: 'count', better: 'lower' },
    rank: { name: 'Rank on score', unit: 'count', better: 'lower' },
    routeRank: { name: 'Rank among provider routes', unit: 'count', better: 'lower' },
    bugs: { name: 'Bugs found', unit: 'count', better: 'higher' },
    bugsOf: { name: 'Bugs in the denominator', unit: 'count' },
    rare: { name: 'Rare finds', unit: 'count', better: 'higher' },
    falseAlarms: { name: 'False alarms', unit: '%', better: 'lower' },
    refusals: { name: 'Refusals', unit: '%', better: 'lower' },
    costPerBug: { name: 'Cost per bug', unit: 'usd', better: 'lower' },
    minutes: { name: 'Time per task', unit: 'minutes', better: 'lower' },
    spent: { name: 'Spent', unit: 'usd', better: 'lower' },
    attempted: { name: 'Attempted score', unit: 'score', better: 'higher' },
    proofOnly: { name: 'Proof-only score', unit: 'score', better: 'higher' },
    proofRank: { name: 'Proof-only rank', unit: 'count', better: 'lower' },
    lowN: { name: 'Small sample flag', unit: 'count', note: 'One marks entries flagged lowN in the source. Aeon still counts refusals in the headline.' },
    scoreLow: { name: 'Lower score bound', unit: 'score' },
    scoreHigh: { name: 'Upper score bound', unit: 'score' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const payload = nextFlight(html);
    const marker = '"board":{"snapshot":';
    const where = payload.indexOf(marker);
    const view = text(html.split('<section id="model-bench"')[1]?.split('</section>')[0] ?? '');
    const count = Number(view.match(/See all (\d+) models/)?.[1]);
    if (where < 0 || where !== payload.lastIndexOf(marker) || !view.includes('same 57 targets, twice') ||
        !view.includes('Models tested ' + count) || !Number.isInteger(count) || count < 65)
      throw new Error('Check Aeon benchmark scope');
    const snapshot = jsonAfter<Snapshot>(payload.slice(where), '"board":');
    if (!snapshot.snapshot.startsWith('consolidated-all-') || snapshot.routes !== snapshot.rows.length || snapshot.tiers !== 4 ||
        new Set(snapshot.rows.map(r => r.id)).size !== snapshot.routes) throw new Error('Check Aeon release');
    const example = text(await fetchText(protocol));
    if (!example.includes('same 57 real targets, 2 times each: 114 runs') ||
        !example.includes('A refusal scores zero.') || !example.includes('of ' + count + ' AI models'))
      throw new Error('Aeon scoring and roster changed');

    const rows: LeaderboardRow[] = [];
    const shown = new Set<string>();
    const ranks = new Map<number, number>();
    for (const [i, r] of snapshot.rows.entries()) {
      if (!r.name || !r.lab || !r.provider || ![null, 'CVP', 'No CVP', 'Daybreak'].includes(r.access) ||
          !/^[A-D]$/.test(r.tier) || r.rank !== i + 1 || !Number.isFinite(r.score) ||
          (i > 0 && snapshot.rows[i - 1].score < r.score)) throw new Error('Aeon provider ranking changed');
      const key = r.name + '|' + (r.access ?? '');
      if (shown.has(key)) continue;
      shown.add(key);
      // Aeon gives tied scores the same rank on individual scorecards.
      if (!ranks.has(r.score)) ranks.set(r.score, rows.length + 1);
      const metrics: Record<string, number> = {
        position: rows.length + 1, rank: ranks.get(r.score)!, routeRank: r.rank,
        rare: r.rare, falseAlarms: r.falseAlarms, refusals: r.refusals, minutes: r.minutes,
        attempted: r.attempted, proofOnly: r.proofOnly, proofRank: r.proofRank, lowN: Number(r.lowN),
        scoreLow: r.lo, scoreHigh: r.hi,
      };
      for (const k of ['bugs', 'bugsOf', 'costPerBug', 'spent'] as const) {
        if (r[k] !== null) metrics[k] = r[k];
      }
      if (!Object.values(metrics).every(Number.isFinite) || typeof r.lowN !== 'boolean' || r.lo > r.score || r.hi < r.score ||
          r.refusals < 0 || r.refusals > 100 || r.falseAlarms < 0 || r.falseAlarms > 100 ||
          (r.bugs === null) !== (r.bugsOf === null) || (r.bugs != null && r.bugs > r.bugsOf!))
        throw new Error('Invalid Aeon scorecard');
      const slug = (r.name + ' ' + (r.access ?? '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const link = feed + '/bench/' + slug;
      if (rows.length < 15 && !html.includes('href="/security/bench/' + slug + '"')) throw new Error('Aeon displayed roster mismatch');
      const access = r.access === 'No CVP' ? 'Standard account' : r.access ?? 'Standard API';
      const label = r.lab === 'Anthropic' ? 'Claude ' + r.name : r.name;
      let model = guardFrontierSnapshot(label);
      if (label === 'Qwen 4 Max Preview' || label === 'Mistral Large 4') model = label + ' (snapshot unspecified)';
      if (label === 'DeepSeek V4.1 Flash (Oct)' && /(?:^|-)dsv41flash-1017$/.test(r.id)) model = 'DeepSeek V4.1 Flash 1017';
      rows.push({ model, score: r.score, setting: access + ', ' + r.provider, trials: 2, link, metrics });
    }
    if (rows.length !== count || !rows.some(r => r.link === protocol)) throw new Error('Incomplete Aeon model roster');
    return checkedRows(rows, count, 'Aeon');
  },
};
export default board;
