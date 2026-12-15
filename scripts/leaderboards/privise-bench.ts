import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemma 3 Instruct|27B': 'Gemma-3-27B-it',
  'Gemma 4 Instruct|26B-A4B': 'Gemma-4-26B-A4B-it',
  'Llama 4 Scout Instruct|17B': 'Llama-4-Scout',
  'GPT-5.6 (Luna)|Unknown': 'GPT-5.6 Luna',
};

const board: Leaderboard = {
  benchmark: 'privise-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.06516',
  feed: 'https://arxiv.org/html/2612.06516',
  terms: 'Table 1 from the PriViSE-Bench paper (arXiv:2612.06516, CC BY 4.0).',
  headline: 'Balanced accuracy (scaled to percentage) on contextual image privacy labeling under taxonomy-guided Prompt T.',
  stats: {
    promptTF1: { name: 'Prompt T Macro F1', unit: '%' },
    promptGBa: { name: 'Prompt G Balanced Accuracy', unit: '%' },
    promptGF1: { name: 'Prompt G Macro F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.06516');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /privacy-label performance/i.test(t.caption));
    if (!tbl) throw new Error('PriViSE-Bench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const fam = r[0]?.trim() ?? '';
      const sz = r[1]?.trim() ?? '';
      const strat = r[2]?.trim() ?? '';
      if (!fam || !/zero-shot|few-shot/i.test(strat) || isRefRow(fam)) continue;
      const gBa = firstNum(r[3]);
      const gF1 = firstNum(r[4]);
      const tBa = firstNum(r[9]);
      const tF1 = firstNum(r[10]);
      if (tBa === undefined) continue;
      const key = fam + '|' + sz;
      const modelName = MODEL_MAP[key]
        ?? (sz && sz !== '-' && !/unknown/i.test(sz)
          ? fam.replace(/\s+Instruct$/i, '') + '-' + sz + (/Instruct$/i.test(fam) ? '-Instruct' : '')
          : fam.replace(/\s*\(([^)]+)\)/g, ' $1').trim());
      rows.push({
        model: guardSnapshot(modelName),
        setting: strat,
        score: round(tBa * 100, 1),
        metrics: {
          ...(tF1 !== undefined ? { promptTF1: round(tF1 * 100, 1) } : {}),
          ...(gBa !== undefined ? { promptGBa: round(gBa * 100, 1) } : {}),
          ...(gF1 !== undefined ? { promptGF1: round(gF1 * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
