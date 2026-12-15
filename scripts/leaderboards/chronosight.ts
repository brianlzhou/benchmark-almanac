import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.16334';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const board: Leaderboard = {
  benchmark: 'chronosight',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Direct-prompting average across five visual temporal reasoning tasks (ChronoRank Kendall tau plus four accuracy tasks, scaled to 0-100%) from Table 4 of arXiv:2606.16334. Temporal-cue average from Table 5 is in stats.',
  headline: 'Direct-prompting average across 5 visual temporal reasoning tasks (Table 4)',
  stats: {
    chronoRank: { name: 'ChronoRank', unit: 'score', better: 'higher', note: "Kendall's tau (-1 to 1) on chronological ordering under direct prompting" },
    chronoLocate: { name: 'ChronoLocate', unit: '%', better: 'higher', note: 'Stage localization accuracy under direct prompting' },
    chronoDelta: { name: 'ChronoDelta', unit: '%', better: 'higher', note: 'Elapsed-time estimation accuracy under direct prompting' },
    chronoReverse: { name: 'ChronoReverse', unit: '%', better: 'higher', note: 'Reversal detection accuracy under direct prompting' },
    chronoOdd: { name: 'ChronoOdd', unit: '%', better: 'higher', note: 'Temporal outlier identification accuracy under direct prompting' },
    temporalCueAvg: { name: 'Temporal-cue Avg', unit: '%', better: 'higher', note: 'Five-task average under temporal-cue prompting (Table 5)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /direct prompting/i.test(t.caption));
    if (!t4) throw new Error('chronosight: Table 4 not found');

    const t5 = tables.find((t) => /Table\s*5\b/i.test(t.caption) && /Temporal-cue/i.test(t.caption));
    const t5Map = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const avg = firstNum(r[6]);
        if (name && avg !== undefined) t5Map.set(name.toLowerCase(), round(avg * 100));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /human/i.test(raw)) continue;
      const tau = firstNum(r[1]);
      const loc = firstNum(r[2]);
      const delta = firstNum(r[3]);
      const rev = firstNum(r[4]);
      const odd = firstNum(r[5]);
      const avg = firstNum(r[6]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (tau !== undefined) metrics.chronoRank = round(tau, 3);
      if (loc !== undefined) metrics.chronoLocate = round(loc * 100);
      if (delta !== undefined) metrics.chronoDelta = round(delta * 100);
      if (rev !== undefined) metrics.chronoReverse = round(rev * 100);
      if (odd !== undefined) metrics.chronoOdd = round(odd * 100);
      const tc = t5Map.get(raw.toLowerCase());
      if (tc !== undefined) metrics.temporalCueAvg = tc;

      rows.push({
        model: guardSnapshot(raw),
        score: round(avg * 100),
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return rows;
  },
};

export default board;
