// SMolInstruct (arXiv:2402.09391, Tables 1 and 2): 14-task chemistry instruction-tuning benchmark
// reporting unweighted mean accuracy/EM (%) across all 11 percentage tasks (name conversion, property
// classification, molecule generation, forward synthesis, retrosynthesis), with RMSE and METEOR in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2402.09391';
const r2 = (v: number) => Math.round(v * 100) / 100;

function normModel(raw: string): string {
  const s = raw.replace(/\{\}_\{([^}]+)\}/g, '-$1').replace(/\s+/g, ' ').trim();
  if (/^(?:Llama 2|Code Llama|Mistral)$/i.test(s)) return `${s} (size unspecified)`;
  return s;
}

const board: Leaderboard = {
  benchmark: 'smolinstruct',
  static: 'paper',
  url: 'https://arxiv.org/abs/2402.09391',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean accuracy/EM (%) across the 11 percentage tasks in Tables 1 and 2, with ESOL/Lipo RMSE and molecule captioning METEOR in stats.',
  parts: {
    ncI2f: 'NC-I2F EM',
    ncI2s: 'NC-I2S EM',
    ncS2f: 'NC-S2F EM',
    ncS2i: 'NC-S2I EM',
    ppBbbp: 'PP-BBBP Acc',
    ppClintox: 'PP-ClinTox Acc',
    ppHiv: 'PP-HIV Acc',
    ppSider: 'PP-SIDER Acc',
    mgEm: 'Molecule Generation EM',
    fsEm: 'Forward Synthesis EM',
    rsEm: 'Retrosynthesis EM',
  },
  stats: {
    esolRmse: { name: 'PP-ESOL RMSE', unit: 'score', better: 'lower' },
    lipoRmse: { name: 'PP-Lipo RMSE', unit: 'score', better: 'lower' },
    mcMeteor: { name: 'Molecule Captioning METEOR', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const grids = paperTables(html).map(grid);
    const t1 = grids.find((t) => t.length >= 16 && t[0]?.length === 12 && t[1]?.[1] === 'I2F' && t[1]?.[11] === 'SIDER');
    const t2 = grids.find((t) => t.length >= 16 && t[0]?.length === 11 && t[1]?.[1] === 'METEOR' && t[0]?.[8] === 'RS');
    if (!t1 || !t2) throw new Error('SMolInstruct Tables 1 and 2 not found');

    const t2Map = new Map<string, { meteor?: number; mgEm?: number; fsEm?: number; rsEm?: number }>();
    for (const r of t2.slice(3)) {
      if (r[0] === r[1]) continue;
      const m = normModel(r[0] ?? '');
      if (!m || /^SoTA$/i.test(m)) continue;
      t2Map.set(m, { meteor: num(r[1]), mgEm: num(r[2]), fsEm: num(r[5]), rsEm: num(r[8]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.slice(3)) {
      if (r[0] === r[1]) continue;
      const model = normModel(r[0] ?? '');
      if (!model || /^SoTA$/i.test(model)) continue;
      const p2 = t2Map.get(model);
      if (!p2) continue;
      const pctVals = [
        num(r[1]), num(r[2]), num(r[4]), num(r[5]),
        num(r[8]), num(r[9]), num(r[10]), num(r[11]),
        p2.mgEm, p2.fsEm, p2.rsEm,
      ];
      if (pctVals.some((v) => v === undefined)) continue;
      const v = pctVals as number[];
      const metrics: Record<string, number> = {
        ncI2f: v[0], ncI2s: v[1], ncS2f: v[2], ncS2i: v[3],
        ppBbbp: v[4], ppClintox: v[5], ppHiv: v[6], ppSider: v[7],
        mgEm: v[8], fsEm: v[9], rsEm: v[10],
      };
      const esol = num(r[6]); if (esol !== undefined) metrics.esolRmse = esol;
      const lipo = num(r[7]); if (lipo !== undefined) metrics.lipoRmse = lipo;
      if (p2.meteor !== undefined) metrics.mcMeteor = p2.meteor;
      rows.push({
        model,
        score: r2(v.reduce((a, b) => a + b, 0) / v.length),
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
