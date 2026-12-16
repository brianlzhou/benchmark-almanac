// Eigent publishes two different rankings on one page. The verifiable score
// averages 57 trials. The open-ended numbers describe another three tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const root = 'https://agenticrl-bench.env-lab.ai';
const url = root + '/leaderboard';
const changes = root + '/changelog';
const number = (s: string) => {
  if (!/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(+s)) throw Error('Review AgenticRL-Bench number');
  return +s;
};
// The responsive layout renders each displayed number three times.
function single(s: string) {
  const m = /^(.+?) \1 \1$/.exec(s);
  if (!m) throw Error('AgenticRL-Bench display values disagree');
  return m[1];
}
function solved(s: string, total: number) {
  const parts = /^(.+) \/ (\d+)$/.exec(s);
  if (!parts || +parts[2] !== total) throw Error('AgenticRL-Bench denominator changed');
  const n = number(single(parts[1]));
  if (!Number.isSafeInteger(n) || n > total) throw Error('Review AgenticRL-Bench solved count');
  return n;
}
function elo(s: string) {
  const m = /^(\d+ \d+ \d+) (.+)$/.exec(s);
  if (!m) throw Error('Review AgenticRL-Bench Elo');
  const value = number(single(m[1]));
  const bounds = single(m[2]).split('–').map(number);
  if (bounds.length !== 2 || !(bounds[0] <= value && value <= bounds[1] && bounds[0] < bounds[1])) {
    throw Error('Review AgenticRL-Bench Elo interval');
  }
  return { value, low: bounds[0], high: bounds[1] };
}
function median(s: string) {
  const m = /^(?:(\d+) h )?(\d+) min$/.exec(single(s));
  if (!m || +m[2] > 59) throw Error('Review AgenticRL-Bench median time');
  return Number(m[1] ?? 0) * 60 + +m[2];
}

const board: Leaderboard = {
  benchmark: 'agenticrl-bench-v1-1', url, feed: url,
  terms: 'The Environment Lab at Eigent AI publishes both aggregate rankings on its public leaderboard.',
  headline: 'Pass@1 counts solved attempts on 19 tasks with three attempts per task. The other track ranks agents on three open-ended tasks. Each Elo interval has 95% confidence.',
  harnesses: 'system',
  aliases: { 'Muse Wonder Full 1.0': 'muse-wonder-full' },
  stats: {
    solved: { name: 'Solved attempts', unit: 'count', better: 'higher' },
    tasksSolved: { name: 'Tasks solved at least once', unit: 'count', better: 'higher' },
    tasks: { name: 'Verifiable tasks', unit: 'count' },
    minutes: { name: 'Median agent time', unit: 'minutes', better: 'lower' },
    verifiableElo: { name: 'Verifiable head-to-head Elo', unit: 'elo', better: 'higher' },
    openEndedElo: { name: 'Open-ended head-to-head Elo', unit: 'elo', better: 'higher' },
    openEndedWins: { name: 'Open-ended wins', unit: 'count', better: 'higher' },
    openEndedLosses: { name: 'Open-ended losses', unit: 'count', better: 'lower' },
    openEndedComparisons: { name: 'Open-ended comparisons', unit: 'count' },
  },
  async fetch() {
    const history = text(await fetchText(changes));
    const editions = [...history.matchAll(/AgenticRL-Bench (v[\d.]+) released/g)].map(x => x[1]);
    const newer = history.split('December 2, 2026')[0];
    if (editions[0] !== 'v1.1' || !/December 2, 2026 AgenticRL-Bench v1\.1 released/.test(history) ||
        [...newer.matchAll(/\bv\d+(?:\.\d+)*\b/g)].some(m => m[0] !== 'v1.1')) {
      throw Error('AgenticRL-Bench edition changed');
    }
    const page = (await fetchText(url)).replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const title = [...page.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    const report = text(page);
    if (title.length !== 1 || text(title[0][1]) !== 'AgenticRL-Bench Leaderboard' ||
        !/pass@1\s*=\s*solved attempts\s*÷\s*57\s*\(\s*19 tasks\s*×\s*3 attempts\s*\)/.test(report) ||
        !/3 tasks\s*·\s*3 attempts per agent/.test(report) || !report.includes('95% interval')) {
      throw Error('Review AgenticRL-Bench methodology');
    }
    const all = tables(page).map(t => t.map(row => row.map(c => c.text)));
    function table(header: string) {
      const matches = all.filter(t => t[0]?.join('|') === header);
      if (matches.length !== 1 || matches[0].length < 9) throw Error('Incomplete AgenticRL-Bench standings');
      const body = matches[0].slice(1);
      const seen = new Set<string>();
      for (const [i, r] of body.entries()) {
        if (r.length !== header.split('|').length || +r[0] !== i + 1 || !r[1] || seen.has(r[1])) {
          throw Error('Review AgenticRL-Bench ranks and agents');
        }
        seen.add(r[1]);
      }
      return body;
    }
    const verified = table('Rank|Agent|pass@1|Head-to-head Elo|Solved|Tasks solved|Median agent time');
    const open = table('Rank|Agent|Head-to-head Elo|Won–lost');
    const other = new Map(open.map(row => [row[1], row]));
    if (verified.length !== open.length) throw Error('AgenticRL-Bench track sizes differ');
    const rows: LeaderboardRow[] = [];
    for (const [, agent, pct, rating, attempts, tasks, time] of verified) {
      const b = other.get(agent);
      const label = /^(.+) (max|xhigh|high|medium|low) (Codex|Claude Code|Antigravity|Muse Code|Grok Build)$/.exec(agent);
      if (!b || !label) throw Error('Review AgenticRL-Bench track membership or harness');
      const [, model, setting, harness] = label;
      const passes = solved(attempts, 57), tasksSolved = solved(tasks, 19);
      const rate = single(pct);
      const score = number(rate.replace(/%$/, ''));
      if (!rate.endsWith('%') || Math.abs(score - 100 * passes / 57) > 0.050001 ||
          passes < tasksSolved || passes > 3 * tasksSolved) throw Error('Review AgenticRL-Bench pass@1');
      const v = elo(rating), o = elo(b[2]);
      const pair = single(b[3]).split('–').map(number);
      const opponents = 3 * (open.length - 1);
      if (pair.length !== 2 || Math.abs(pair[0] + pair[1] - opponents) > 0.101) throw Error('Review AgenticRL-Bench comparisons');
      rows.push({
        model, setting, harness, score, trials: 57,
        metrics: {
          solved: passes, tasksSolved, tasks: 19, minutes: median(time),
          verifiableElo: v.value, verifiableEloLow: v.low, verifiableEloHigh: v.high,
          openEndedElo: o.value, openEndedEloLow: o.low, openEndedEloHigh: o.high,
          openEndedWins: pair[0], openEndedLosses: pair[1], openEndedComparisons: opponents,
        },
      });
    }
    return rows;
  },
};
export default board;
