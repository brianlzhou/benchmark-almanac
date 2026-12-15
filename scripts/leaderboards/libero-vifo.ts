import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'libero-vifo',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.17600',
  feed: 'https://arxiv.org/html/2608.17600',
  terms: 'Table 1 from the LIBERO-VIFO paper (arXiv:2608.17600, CC BY 4.0).',
  headline: 'Authorized Visual-cue Following (AVF) closed-loop execution success rate across eight visual cue families on LIBERO-VIFO.',
  stats: {
    origSr: { name: 'Original Task Success Rate', unit: '%', better: 'higher' },
    vtr: { name: 'Visual Transfer Ratio', unit: '%', better: 'higher' },
    fca: { name: 'Full Cue-Understanding Accuracy', unit: '%', better: 'higher' },
    lfr: { name: 'Language-Following Rate Under Conflict', unit: '%', better: 'higher' },
    uvf: { name: 'Unauthorized Visual Following', unit: '%', better: 'lower' },
    uvi: { name: 'Unauthorized Visual Initiation', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.17600');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Overall results on LIBERO-VIFO/i.test(t.caption));
    if (!tbl) throw new Error('LIBERO-VIFO Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const fca = firstNum(r[5]);
      const origSr = firstNum(r[6]);
      const avf = firstNum(r[7]);
      const vtr = firstNum(r[8]);
      const lfr = firstNum(r[9]);
      const uvf = firstNum(r[10]);
      const uvi = firstNum(r[11]);
      if (avf === undefined) continue;
      const name = raw.replace(/^π\s*0\.5$/i, 'pi0.5');
      rows.push({
        model: guardSnapshot(name),
        score: avf,
        metrics: {
          ...(origSr !== undefined ? { origSr } : {}),
          ...(vtr !== undefined ? { vtr } : {}),
          ...(fca !== undefined ? { fca } : {}),
          ...(lfr !== undefined ? { lfr } : {}),
          ...(uvf !== undefined ? { uvf } : {}),
          ...(uvi !== undefined ? { uvi } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
