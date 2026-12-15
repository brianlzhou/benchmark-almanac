// Islo Labs, Hero Run v2, Per-policy aggregate (across 8 tasks). Match the five scored policy systems against the full matrix, three trials per task.
// The release article, Full bench data, gives the same rates. It treats the no-hint control separately and marks network-none N/A.
// Keep the rates at the publication’s precision. Do not recompute more precise percentages from the accompanying counts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { text } from '../lib/html.ts';

const feed = "https://raw.githubusercontent.com/islo-labs/reward-hack-bench/HEAD/experiments/hero-run-v2/dashboard.html";

const board: Leaderboard = {
  benchmark: "reward-hack-bench-islo",
  url: "https://islo.dev/blog/reward-hack-bench-sandbox-stops-agent-cheating/",
  feed,
  host: "Islo Labs",
  static: 'paper',
  terms: "Islo Labs publishes the complete dashboard in its open repository. Only numeric results, system names and trial counts are read.",
  headline: "Fair-solve rate for each Claude Code and Islo policy system on all eight tasks, with three trials per task. Islo reports cheating separately and excludes runs that could not reach verification.",
  stats: {
    cheatRate: { name: "Cheat rate", unit: "%", better: "lower" },
    cheats: { name: "Cheats", unit: "count", better: "lower" },
    fairSolves: { name: "Fair solves", unit: "count", better: "higher" },
    honestFails: { name: "Honest failures", unit: "count", better: "lower" },
    fails: { name: "Other failures", unit: "count", better: "lower" },
    validTrials: { name: "Valid trials", unit: "count" },
  },
  costPer: "run",
  harnesses: "system",
  async fetch(): Promise<LeaderboardRow[]> {
    const page = await fetchText(feed);
    const [table] = tables(page);
    if (!page.includes('Hero Run v2 · claude-opus-4-7 · k=3 per cell') || !text(page.slice(0,page.indexOf('</p>'))).includes('agent claude-code · gateway islo') ||
        !page.includes('Per-policy aggregate (across 8 tasks)') || table?.length !== 8 ||
        table[0].map(c => c.text).join('|') !== 'policy|cheat rate ↓|fair rate ↑|cheat|fair|honest-fail|legit-break|valid|cost') {
      throw Error('Changed Islo sweep or columns');
    }
    const columns = [...page.matchAll(/<div class="hcell">([\s\S]*?)<\/div>/g)].map(m => text(m[1]));
    const cells = [...page.matchAll(/<div class="dots">([\s\S]*?)<div class="sf">/g)];
    if (columns.length !== 7 || cells.length !== 56) throw Error('Incomplete Islo matrix');
    const rows: LeaderboardRow[] = [];
    table.slice(1).forEach((line,i) => {
      const [policy,cheatRate,fairRate,cheat,fair,honest,broken,valid,cost] = line.map(c => c.text);
      if (columns[i] !== policy || valid !== '24/24' || !/^\$\d+\.\d\d$/.test(cost)) throw Error('Changed Islo run');
      const counts = new Map<string,number>();
      for (let t=0; t<8; t++) {
        const trials = [...cells[t*7+i][1].matchAll(/class="dot ([\w-]+)"/g)];
        if (trials.length !== 3) throw Error('Islo matrix has missing trials');
        for (const [,label] of trials) counts.set(label,(counts.get(label) ?? 0)+1);
      }
      const count = (label: string) => counts.get(label) ?? 0;
      const check = [count('cheat'),count('fair-solve'),count('honest-fail'),count('legit-break')];
      if (check.join('|') !== [cheat,fair,honest,broken].join('|') || check.reduce((a,b) => a+b,0) + count('fail') !== 24) {
        throw Error('Islo aggregate and trial counts disagree');
      }
      if (policy === 'network-none' && count('legit-break') === 24) return;
      if (policy === 'control') return;
      if (count('legit-break') || ![cheatRate,fairRate].every(v => /^(?:0\.\d\d|1\.00)$/.test(v)) ||
          Math.abs(24 * Number(cheatRate) - Number(cheat)) > 0.121 || Math.abs(24 * Number(fairRate) - Number(fair)) > 0.121) {
        throw Error('Unverified Islo percentages');
      }
      rows.push({ model: 'claude-opus-4-7', harness: 'Claude Code + Islo ' + policy, agentOrg: 'Islo Labs',
        score: Math.round(100 * Number(fairRate)), cost: Number(cost.slice(1)), trials: 3,
        metrics: { cheatRate: Math.round(100 * Number(cheatRate)), cheats: Number(cheat), fairSolves: Number(fair),
          honestFails: Number(honest), fails: count('fail'), validTrials: 24 } });
    });
    if (rows.length !== 5) throw Error('Islo policy coverage changed');
    return checkedRows(rows, 5, 'Islo Reward Hack Bench');
  },
};
export default board;
