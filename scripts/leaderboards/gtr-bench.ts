import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.07791';

const MODEL_MAP: Record<string, string> = {
  'Claude-3-7-Sonnet': 'Claude 3.7 Sonnet',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
};

export default {
  benchmark: 'gtr-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GTR-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 4.`,
  headline: 'Overall geo-temporal reasoning score (%) across outdoor and indoor camera networks on GTR-Bench from Table 4, with outdoor and indoor task scores in parts.',
  parts: {
    outGl: { name: 'Outdoor Geo-Location', group: 'GTR-Outdoor' },
    outAti: { name: 'Outdoor Arrival Time-Interval', group: 'GTR-Outdoor' },
    outMs: { name: 'Outdoor Motion-State', group: 'GTR-Outdoor' },
    outCr: { name: 'Outdoor Camera Re-ID', group: 'GTR-Outdoor' },
    outNsf: { name: 'Outdoor Next-Seen Forecast', group: 'GTR-Outdoor' },
    outTf: { name: 'Outdoor Trajectory Forecast', group: 'GTR-Outdoor' },
    outMttf: { name: 'Outdoor Multi-Target Forecast', group: 'GTR-Outdoor' },
    inGl: { name: 'Indoor Geo-Location', group: 'GTR-Indoor' },
    inAti: { name: 'Indoor Arrival Time-Interval', group: 'GTR-Indoor' },
    inMs: { name: 'Indoor Motion-State', group: 'GTR-Indoor' },
    inCr: { name: 'Indoor Camera Re-ID', group: 'GTR-Indoor' },
    inNsf: { name: 'Indoor Next-Seen Forecast', group: 'GTR-Indoor' },
    inTf: { name: 'Indoor Trajectory Forecast', group: 'GTR-Indoor' },
    inMttf: { name: 'Indoor Multi-Target Forecast', group: 'GTR-Indoor' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4:/i.test(x.caption) && /GTR-Bench Results/i.test(x.caption));
    if (!t) throw new Error('gtr-bench: Table 4 not found');

    const keys = [
      'outGl', 'outAti', 'outMs', 'outCr', 'outNsf', 'outTf', 'outMttf',
      'inGl', 'inAti', 'inMs', 'inCr', 'inNsf', 'inTf', 'inMttf',
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Proprietary|Open-source|Human Level|ReID Baseline)/i.test(raw)) continue;
      const avg = firstNum(r[16]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`gtr-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
