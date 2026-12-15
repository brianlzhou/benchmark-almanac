// DecisionPivot evaluates decision models and general LLMs on paired contrast cases across 13 task families.
// Table 4 reports main pair accuracy (%) with 95% intervals for 40 decision models, and Table D10 reports 14 general models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2610.28522';

function parseParams(s: string | undefined): number | undefined {
  const m = s?.trim().match(/^(\d+(?:\.\d+)?)B/i);
  if (m) return Number(m[1]);
  const mm = s?.trim().match(/^(\d+(?:\.\d+)?)M/i);
  if (mm) return Number(mm[1]) / 1000;
  return undefined;
}

function parsePairCell(cell: string | undefined): { score: number; low?: number; high?: number } | undefined {
  if (!cell) return undefined;
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  if (m) return { score: Number(m[1]), low: Number(m[2]), high: Number(m[3]) };
  const s = num(cell);
  return s !== undefined ? { score: s } : undefined;
}

const board: Leaderboard = {
  benchmark: 'decisionpivot',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.28522',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2610.28522 with robots.txt allowing HTML access.',
  parts: {
    level3: { name: 'Level 3 pair accuracy', unit: '%', better: 'higher' },
  },
  stats: {
    itemAccuracy: { name: 'Item accuracy', unit: '%', better: 'higher' },
    autoAt5: { name: 'Auto coverage at 5% error', unit: '%', better: 'higher' },
    referenceScore: { name: 'Reference track score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatInlinePaperTables(await paperHtml(FEED));
    const t4 = ts.find((g) => g[0]?.[0] === 'decision model' && g[0]?.[4] === 'pair accuracy' && g.length >= 40);
    const td10 = ts.find((g) => g[0]?.[0] === 'model' && g[0]?.[1] === 'provider' && g[0]?.[4] === 'pair accuracy' && g.length >= 14);
    if (!t4 || !td10) throw new Error('DecisionPivot Table 4 or Table D10 not found');

    const rows: LeaderboardRow[] = [];

    for (const r of t4.slice(1)) {
      const model = (r[0] ?? '').replace(/\s*[†‡§¶]+$/g, '').trim();
      const pair = parsePairCell(r[4]);
      if (!model || !pair) continue;
      const metrics: Record<string, number> = {};
      const itemAccuracy = num(r[3]);
      const level3 = num(r[5]);
      const autoAt5 = num(r[6]);
      const referenceScore = num(r[7]);
      if (itemAccuracy !== undefined) metrics.itemAccuracy = itemAccuracy;
      if (level3 !== undefined) metrics.level3 = level3;
      if (autoAt5 !== undefined) metrics.autoAt5 = autoAt5;
      if (referenceScore !== undefined) metrics.referenceScore = referenceScore;
      const params = parseParams(r[2]);
      rows.push({
        model,
        setting: 'Decision model',
        score: pair.score,
        ...(pair.low !== undefined && pair.high !== undefined ? { low: pair.low, high: pair.high } : {}),
        ...(params !== undefined ? { params } : {}),
        metrics,
      });
    }

    let section = '';
    for (const r of td10.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/^General chat models/i.test(raw)) { section = 'API'; continue; }
      if (/^Open general models/i.test(raw)) { section = 'Open one-pass'; continue; }
      const pair = parsePairCell(r[4]);
      if (!raw || !pair) continue;
      const cleaned = raw.replace(/\s*[†‡§¶]+$/g, '').trim();
      const parts = cleaned.split(/,\s*/);
      const model = parts[0].trim();
      const setting = parts.length > 1 ? parts.slice(1).join(', ') : section === 'Open one-pass' ? 'One pass, option-key probabilities' : 'API';
      const metrics: Record<string, number> = {};
      const itemAccuracy = num(r[3]);
      const level3 = num(r[5]);
      const autoAt5 = num(r[6]);
      const referenceScore = num(r[7]);
      if (itemAccuracy !== undefined) metrics.itemAccuracy = itemAccuracy;
      if (level3 !== undefined) metrics.level3 = level3;
      if (autoAt5 !== undefined) metrics.autoAt5 = autoAt5;
      if (referenceScore !== undefined) metrics.referenceScore = referenceScore;
      const params = parseParams(r[2]);
      rows.push({
        model,
        setting,
        score: pair.score,
        ...(pair.low !== undefined && pair.high !== undefined ? { low: pair.low, high: pair.high } : {}),
        ...(params !== undefined ? { params } : {}),
        metrics,
      });
    }
    return checked(rows, 54);
  },
};

export default board;
