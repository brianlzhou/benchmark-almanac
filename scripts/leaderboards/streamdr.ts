import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'streamdr',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.41405',
  feed: 'https://arxiv.org/html/2611.41405',
  terms: 'Table 3 from the StreamDR paper (arXiv:2611.41405, CC BY 4.0).',
  headline: 'Overall accuracy on StreamDR streaming video reasoning across turn-based, streaming, and StreamDR-Live evaluations.',
  stats: {
    stg: { name: 'StreamDR STG accuracy', unit: '%', better: 'higher' },
    stt: { name: 'StreamDR STT accuracy', unit: '%', better: 'higher' },
    cmo: { name: 'StreamDR CMO accuracy', unit: '%', better: 'higher' },
    dfr: { name: 'StreamDR DFR accuracy', unit: '%', better: 'higher' },
    ctc: { name: 'StreamDR CTC accuracy', unit: '%', better: 'higher' },
    enr: { name: 'Backward ENR', unit: '%' },
    apr: { name: 'Backward APR', unit: '%' },
    unanswerable: { name: 'Unanswerable Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.41405');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /StreamDR/i.test(t.caption));
    if (!tbl) throw new Error('StreamDR Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^\(A\)/i.test(name)) { section = 'Turn-based'; continue; }
      if (/^\(B\)/i.test(name)) { section = 'Streaming'; continue; }
      if (/^\(C\)/i.test(name)) { section = 'StreamDR-Live'; continue; }
      if (/^Method$/i.test(name) || isRefRow(name)) continue;
      const enr = firstNum(r[2]);
      const apr = firstNum(r[3]);
      const unans = firstNum(r[9]);
      const overall = firstNum(r[10]);
      if (overall === undefined) continue;
      const detail: Record<string, number> = {};
      for (const [c, key] of [[4, 'STG'], [5, 'STT'], [6, 'CMO'], [7, 'DFR'], [8, 'CTC']] as const) {
        if (tbl.rows[1]?.[c] === key && /^\d+(?:\.\d+)?$/.test(r[c])) detail[key.toLowerCase()] = Number(r[c]);
      }
      const size = r[1]?.match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: guardSnapshot(name),
        ...(section ? { setting: section } : {}),
        score: overall,
        metrics: {
          ...detail,
          ...(enr !== undefined ? { enr } : {}),
          ...(apr !== undefined ? { apr } : {}),
          ...(unans !== undefined ? { unanswerable: unans } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
