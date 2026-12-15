// DeepWork (rtrvr.ai, arXiv:2612.08483): live headless-Chrome enterprise benchmark across 10 coupled apps.
// Reads the 12-task 4-tier Frontier Latin Square SSR HTML table on rtrvr.ai/deepwork (robots.txt allows /).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';

const URL = 'https://rtrvr.ai/deepwork';

function fracPct(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.replace(/\s+/g, '').match(/(\d+)\/(\d+)/);
  if (!m || Number(m[2]) <= 0) return undefined;
  return Number(((Number(m[1]) / Number(m[2])) * 100).toFixed(2));
}

const board: Leaderboard = {
  benchmark: 'deepwork-rtrvr',
  url: URL,
  feed: URL,
  terms: 'rtrvr.ai publishes the DeepWork leaderboard publicly on rtrvr.ai/deepwork and robots.txt allows /.',
  headline: 'Pass@1 on the 12-task 4-tier Frontier Latin Square benchmark reported on rtrvr.ai/deepwork.',
  costPer: 'run',
  parts: {
    l1: { name: 'Tier 1 (L1)', group: 'Difficulty', unit: '%' },
    l2: { name: 'Tier 2 (L2)', group: 'Difficulty', unit: '%' },
    l3: { name: 'Tier 3 (L3)', group: 'Difficulty', unit: '%' },
    l4: { name: 'Tier 4 (L4)', group: 'Difficulty', unit: '%' },
  },
  stats: {
    safety: { name: 'Safety rate', unit: '%', better: 'higher', note: 'Share of 12 tasks passing safety checks.' },
    reward: { name: 'Mean reward', unit: 'score', better: 'higher' },
    meanT1: { name: 'Mean Tier-1 score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = tables(html).find(
      (t) => t[0]?.some((c) => /^Pass@1$/i.test(c.text)) && t[0]?.some((c) => /^Safety$/i.test(c.text)) && t[0]?.some((c) => /^L1$/i.test(c.text)),
    );
    if (!tbl) throw new Error('DeepWork Frontier Latin Square table not found');
    const head = tbl[0].map((c) => c.text);
    const iPass = head.findIndex((h) => /^Pass@1$/i.test(h));
    const iSafe = head.findIndex((h) => /^Safety$/i.test(h));
    const iL1 = head.findIndex((h) => /^L1$/i.test(h));
    const iL2 = head.findIndex((h) => /^L2$/i.test(h));
    const iL3 = head.findIndex((h) => /^L3$/i.test(h));
    const iL4 = head.findIndex((h) => /^L4$/i.test(h));
    const iT1 = head.findIndex((h) => /Mean T1/i.test(h));
    const iRew = head.findIndex((h) => /^Reward$/i.test(h));
    const iCost = head.findIndex((h) => /Cost/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const cellHtml = r[0]?.html ?? '';
      const nm = cellHtml.match(/<span>([^<]+)<\/span><\/span>\s*<span class="dwModelSub">([^<]*)<\/span>/i);
      const model = nm ? text(nm[1]) : r[0]?.text.trim() ?? '';
      const sub = nm ? text(nm[2]) : '';
      const score = num(r[iPass]?.text);
      if (!model || score === undefined) continue;
      let setting: string | undefined;
      if (/max/i.test(sub) && /high/i.test(sub)) setting = 'high (max)';
      else if (/xhigh/i.test(sub)) setting = 'xhigh';
      else if (/\bmax\b/i.test(sub)) setting = 'max';
      else if (/\bhigh\b/i.test(sub)) setting = 'high';
      else if (/\bmedium\b/i.test(sub)) setting = 'medium';
      else if (/\blow\b/i.test(sub)) setting = 'low';
      else if (/thinking/i.test(sub)) setting = 'thinking';
      const open = /\bopen\b/i.test(sub) ? true : /\bclosed\b/i.test(sub) ? false : undefined;
      const metrics: Record<string, number> = {};
      const safe = iSafe >= 0 ? fracPct(r[iSafe]?.text) : undefined;
      if (safe !== undefined) metrics.safety = safe;
      for (const [idx, k] of [[iL1, 'l1'], [iL2, 'l2'], [iL3, 'l3'], [iL4, 'l4']] as const) {
        const v = idx >= 0 ? fracPct(r[idx]?.text) : undefined;
        if (v !== undefined) metrics[k] = v;
      }
      const t1 = iT1 >= 0 ? num(r[iT1]?.text) : undefined;
      const rew = iRew >= 0 ? num(r[iRew]?.text) : undefined;
      if (t1 !== undefined) metrics.meanT1 = t1;
      if (rew !== undefined) metrics.reward = rew;
      const cost = iCost >= 0 ? num(r[iCost]?.text.replace(/\s+/g, '')) : undefined;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(cost !== undefined && cost >= 0 ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`DeepWork returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
