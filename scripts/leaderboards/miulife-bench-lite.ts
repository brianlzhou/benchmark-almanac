// MiuLifeBench Lite (MiuLab AI): 23 Chinese everyday personal-assistant tasks across 19 simulated apps.
// Headline is Outcome-only pass^3 (converted from X/23 to %); judgment-check pass^3 and pass@3 are stored in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://github.com/miulab-ai/miu-life-bench-lite/blob/main/README.en.md';
const FEED = 'https://raw.githubusercontent.com/miulab-ai/miu-life-bench-lite/main/README.en.md';

function fracPct(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!m) return undefined;
  const d = Number(m[2]);
  return d > 0 ? Number(((Number(m[1]) / d) * 100).toFixed(2)) : undefined;
}

function parseTokens(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*([kKmM])?/);
  if (!m) return undefined;
  const mult = m[2]?.toLowerCase() === 'm' ? 1_000_000 : m[2]?.toLowerCase() === 'k' ? 1_000 : 1;
  return Math.round(Number(m[1]) * mult);
}

const board: Leaderboard = {
  benchmark: 'miulife-bench-lite',
  url: URL,
  feed: FEED,
  terms: 'MiuLab AI publishes MiuLifeBench Lite publicly on GitHub under the MIT license (evaluation traces under CC BY 4.0).',
  harnesses: 'system',
  stats: {
    passAt3: { name: 'pass@3 (outcome only)', unit: '%', better: 'higher', note: 'Share of 23 tasks solved in at least one of three rounds.' },
    judgmentPass3: { name: 'pass^3 (with judgment check)', unit: '%', better: 'higher', note: 'Share of 23 tasks passing all three rounds including confirmation-before-acting checks.' },
    judgmentPassAt3: { name: 'pass@3 (with judgment check)', unit: '%', better: 'higher' },
    timePerTask: { name: 'Time per task', unit: 'seconds', better: 'lower' },
    costPerRoundCny: { name: 'Cost per round', unit: 'cny', better: 'lower', note: 'Chinese yuan per full round of 23 tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const all = markdownTables(md);
    const outcome = all.find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('pass^3') && t[0]?.some((c) => /Time per task/i.test(c)),
    );
    if (!outcome) throw new Error('MiuLifeBench Lite outcome-only table not found');
    const judgment = all.find(
      (t) => t[0]?.length === 3 && t[0][0] === 'Model' && t[0][1] === 'pass^3' && t[0][2] === 'pass@3',
    );
    const jMap = new Map<string, { p3?: number; pa3?: number }>();
    for (const r of judgment?.slice(1) ?? []) {
      const m = r[0]?.trim();
      if (!m) continue;
      jMap.set(m, { p3: fracPct(r[1]), pa3: fracPct(r[2]) });
    }
    const toolTbl = all.find(
      (t) => t[0]?.some((c) => /Leaderboard name/i.test(c)) && t[0]?.some((c) => /^Tool$/i.test(c)),
    );
    const toolMap = new Map<string, string>();
    for (const r of toolTbl?.slice(1) ?? []) {
      const m = r[0]?.trim();
      const tool = r[1]?.trim();
      if (m && tool) toolMap.set(m, tool);
    }
    const head = outcome[0];
    const iP3 = head.indexOf('pass^3');
    const iPa3 = head.indexOf('pass@3');
    const iTime = head.findIndex((c) => /Time per task/i.test(c));
    const iOut = head.findIndex((c) => /Output per task/i.test(c));
    const iCost = head.findIndex((c) => /Cost per round/i.test(c));
    const rows: LeaderboardRow[] = [];
    for (const r of outcome.slice(1)) {
      const rawModel = r[0]?.trim();
      const score = fracPct(r[iP3]);
      if (!rawModel || score === undefined) continue;
      let model = rawModel;
      let setting: string | undefined;
      const eff = model.match(/\s+\((xhigh|high|medium|low|max)\)$/i);
      if (eff) {
        setting = eff[1].toLowerCase();
        model = model.slice(0, eff.index).trim();
      }
      const metrics: Record<string, number> = {};
      const pa3 = iPa3 >= 0 ? fracPct(r[iPa3]) : undefined;
      if (pa3 !== undefined) metrics.passAt3 = pa3;
      const j = jMap.get(rawModel);
      if (j?.p3 !== undefined) metrics.judgmentPass3 = j.p3;
      if (j?.pa3 !== undefined) metrics.judgmentPassAt3 = j.pa3;
      const tSec = iTime >= 0 ? num(r[iTime]) : undefined;
      if (tSec !== undefined) metrics.timePerTask = tSec;
      const cny = iCost >= 0 ? num(r[iCost]) : undefined;
      if (cny !== undefined) metrics.costPerRoundCny = cny;
      const tokens = iOut >= 0 ? parseTokens(r[iOut]) : undefined;
      const harness = toolMap.get(rawModel);
      rows.push({
        model,
        score,
        trials: 3,
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        ...(tokens !== undefined && tokens > 0 ? { tokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`MiuLifeBench Lite returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
