import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.17516';

function resolveSimBenchModel(raw: string, type: string): { model: string; setting?: string } {
  if (raw === 'Claude-3.7-Sonnet-4000') {
    return { model: 'Claude 3.7 Sonnet', setting: '4000-token reasoning budget' };
  }
  if (raw === 'o4-mini-high') return { model: 'o4-mini', setting: 'High reasoning' };
  if (raw === 'o4-mini-low') return { model: 'o4-mini', setting: 'Low reasoning' };
  if (raw === 'OLMo-2-0325-32B-Instruct') return { model: 'OLMo-2-32B-Instruct' };

  // Keep Base checkpoints explicitly distinct from Instruct checkpoints
  if (/^Base$/i.test(type)) {
    if (!/(?:-Base|-PT)$/i.test(raw)) {
      return { model: `${raw}-Base` };
    }
  }
  return { model: raw };
}

export default {
  benchmark: 'simbench-human-sim',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SimBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Appendix Tables 7, 8 and 10.`,
  headline:
    'Overall SimBench score S (improvement over uniform baseline scaled to 100, averaged across SimBenchPop and SimBenchGrouped) for all 45 models from Appendix Table 7, with Total Variation Distance (overall, SimBenchPop, and SimBenchGrouped) from Appendix Table 10 in stats.',
  stats: {
    tvd: { name: 'Average Total Variation Distance', unit: 'score', better: 'lower' },
    tvdPop: { name: 'SimBenchPop TVD', unit: 'score', better: 'lower' },
    tvdGrouped: { name: 'SimBenchGrouped TVD', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t7 = tables.find(
      (x) => /^Table 7\s*:/i.test(x.caption) && /SimBench score/i.test(x.caption),
    );
    const t10 = tables.find(
      (x) => /^Table 10\s*:/i.test(x.caption) && /TVD for each model/i.test(x.caption),
    );
    if (!t7) throw new Error('simbench-human-sim: Table 7 not found');

    const tvdMap = new Map<string, { pop?: number; grp?: number; avg?: number }>();
    if (t10) {
      for (const r of t10.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || /^(?:baselines|models|uniform)/i.test(raw)) continue;
        const pop = firstNum(r[1]);
        const grp = firstNum(r[2]);
        const avg = firstNum(r[3]);
        if (avg !== undefined) tvdMap.set(raw, { pop, grp, avg });
      }
    }

    const t8 = tables.find((x) => /^Table 8\s*:/.test(x.caption) && x.rows[0]?.[3] === '95% CI');
    if (!t8 || t8.rows.length !== 9) throw new Error('Missing SimBench Table 8 top-eight scores');
    const uncertainty = new Map(t8.rows.slice(1).map((r) => [r[1], r]));

    const rows: LeaderboardRow[] = [];
    for (const r of t7.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const type = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const s = firstNum(r[3]);
      if (s === undefined) continue;

      const resolved = resolveSimBenchModel(raw, type);
      const model = guardSnapshot(resolved.model);
      const metrics: Record<string, number> = {};
      const tvd = tvdMap.get(raw);
      if (tvd?.avg !== undefined) metrics.tvd = round(tvd.avg, 3);
      if (tvd?.pop !== undefined) metrics.tvdPop = round(tvd.pop, 3);
      if (tvd?.grp !== undefined) metrics.tvdGrouped = round(tvd.grp, 3);

      const detail = uncertainty.get(raw);
      let bounds: Pick<LeaderboardRow, 'low' | 'high'> = {};
      if (detail) {
        // Table 8 renders 40.80(0.43) as math "40.80(0)" followed by text ".43)".
        // Read the printed SE digits and the separate published 95% endpoints independently.
        const stat = detail[2].replace(/\s/g, '').match(/^(\d+\.\d+)\(0\)?(\.\d+)\)∗{0,3}$/);
        const ci = detail[3].match(/^\[(\d+\.\d+), (\d+\.\d+)\]$/);
        if (!stat || Number(stat[1]) !== s || !ci || !(Number(ci[1]) <= s && s <= Number(ci[2]))) {
          throw new Error('SimBench Table 8 mismatch for ' + raw);
        }
        metrics.se = Number(stat[2]);
        bounds = { low: Number(ci[1]), high: Number(ci[2]) };
      }
      const row: LeaderboardRow = {
        model,
        score: round(s, 2),
        ...bounds,
        metrics,
      };
      if (resolved.setting) row.setting = resolved.setting;
      rows.push(row);
    }

    if (rows.filter(r => r.low !== undefined).length !== 8) throw new Error('SimBench Table 8 labels changed');
    if (rows.length < 40) throw new Error(`simbench-human-sim: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
