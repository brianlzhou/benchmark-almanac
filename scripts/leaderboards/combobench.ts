import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.24706';

// Section 3.1 and Tables 5-6 identify exact model names evaluated across all VR games.
const MODEL_MAP: Record<string, string> = {
  'GPT-3.5': 'GPT-3.5-Turbo',
  'GPT-4': 'GPT-4-Turbo',
  'GPT-4o': 'GPT-4o',
  'Gemini-1.5': 'Gemini-1.5-Pro',
  'Mixtral': 'Mixtral-8x7B',
  'LLaMA-3': 'Llama-3-8B',
  'GLM-4': 'GLM-4-Flash',
};

// The appendix reports a separate mean and standard deviation per game, shot count and measure.
const games = [
  ['vivecraft', 'Vivecraft'], ['alyx', 'Half-Life: Alyx'], ['moss', 'Moss: Book II'], ['radius', 'Into the Radius'],
] as const;
const measures = ['NSAS', 'SOP', 'SSC'] as const;
const shots = ['Zero-shot', '1-shot', '3-shot', '5-shot'] as const;
const appendixStats: NonNullable<Leaderboard['stats']> = {};
const appendix: { table: number; game: string; measure: string; shot: string; key: string }[] = [];
for (const [g, [id, game]] of games.entries()) {
  for (const [m, measure] of measures.entries()) {
    for (const shot of shots) {
      const key = id + measure + shot.split('-')[0] + 'Shot';
      const label = game + ' ' + measure + ' (' + shot.toLowerCase() + ')';
      appendixStats[key + 'Mean'] = { name: label + ' mean', unit: 'score', better: 'higher' };
      appendixStats[key + 'Std'] = { name: label + ' standard deviation', unit: 'score' };
      appendix.push({ table: 8 + 3 * g + m, game, measure, shot, key });
    }
  }
}

export default {
  benchmark: 'combobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ComboBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 8 to 19.`,
  headline: 'ComboBench Strict Step-by-Step Matching accuracy (SSM, %) averaged across VR games and shot settings from Table 2, with zero-shot and 5-shot SSM in parts and Normalized Step Alignment Score (NSAS), Sequential Order Preservation (SOP), and Semantic Step Coverage (SSC) in stats.',
  parts: {
    zeroShotSsm: { name: 'Zero-Shot SSM', group: 'Prompting' },
    fiveShotSsm: { name: '5-Shot SSM', group: 'Prompting' },
  },
  stats: {
    ...appendixStats,
    nsas: { name: 'Normalized Step Alignment Score (NSAS)', unit: 'score', better: 'higher' },
    sop: { name: 'Sequential Order Preservation (SOP)', unit: 'score', better: 'higher' },
    ssc: { name: 'Semantic Step Coverage (SSC)', unit: 'score', better: 'higher' },
    zeroShotNsas: { name: 'Zero-Shot NSAS', unit: 'score', better: 'higher' },
    fiveShotNsas: { name: '5-Shot NSAS', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Overall performance across VR games and settings/i.test(x.caption),
    );
    if (!t) throw new Error('combobench: Table 2 not found');

    const detail = new Map<string, Record<string, number>>();
    for (const { table, game, measure, shot, key } of appendix) {
      const sub = tables.find((x) => x.caption.startsWith('Table ' + table + ':') &&
        x.caption.replace('Half Life', 'Half-Life').includes(game) && x.caption.includes('(' + measure + ')'));
      const row = sub?.rows.find((r) => r[0]?.toLowerCase() === shot.toLowerCase());
      if (!sub || !row) continue;
      for (let c = 1; c < sub.rows[0].length; c += 2) {
        if (sub.rows[1][c] !== 'avg' || sub.rows[1][c + 1] !== 'std') continue;
        const label = sub.rows[0][c].toLowerCase();
        const values = detail.get(label) ?? {};
        if (/^\d+(?:\.\d+)?$/.test(row[c])) values[key + 'Mean'] = Number(row[c]);
        if (/^\d+(?:\.\d+)?$/.test(row[c + 1])) values[key + 'Std'] = Number(row[c + 1]);
        detail.set(label, values);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Human\b/i.test(raw)) continue;

      const avgSsm = firstNum(r[1]);
      if (avgSsm === undefined) continue;

      const metrics: Record<string, number> = {};
      const avgNsas = firstNum(r[2]);
      const avgSop = firstNum(r[3]);
      const avgSsc = firstNum(r[4]);
      const zsSsm = firstNum(r[5]);
      const zsNsas = firstNum(r[6]);
      const fsSsm = firstNum(r[9]);
      const fsNsas = firstNum(r[10]);

      if (avgNsas !== undefined) metrics.nsas = round(avgNsas, 3);
      if (avgSop !== undefined) metrics.sop = round(avgSop, 3);
      if (avgSsc !== undefined) metrics.ssc = round(avgSsc, 3);
      if (zsSsm !== undefined) metrics.zeroShotSsm = round(zsSsm, 1);
      if (zsNsas !== undefined) metrics.zeroShotNsas = round(zsNsas, 3);
      if (fsSsm !== undefined) metrics.fiveShotSsm = round(fsSsm, 1);
      if (fsNsas !== undefined) metrics.fiveShotNsas = round(fsNsas, 3);

      const mapped = MODEL_MAP[raw] ?? raw;
      Object.assign(metrics, detail.get(mapped.toLowerCase()));
      rows.push({
        model: guardSnapshot(mapped),
        score: round(avgSsm, 1),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`combobench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
