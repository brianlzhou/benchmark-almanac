import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'harmvideobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.27187',
  feed: 'https://arxiv.org/html/2606.27187',
  terms: 'Table 2 from the HarmVideoBench paper (arXiv:2606.27187, CC BY 4.0).',
  headline: 'Macro-average multiple-choice accuracy across observable evidence, clip-internal meaning, and beyond-clip reasoning layers.',
  parts: {
    observable: { name: 'Observable evidence', group: 'Layer' },
    clipInternal: { name: 'Clip-internal meaning', group: 'Layer' },
    beyondClip: { name: 'Beyond-clip reasoning', group: 'Layer' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.27187');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /HarmVideoBench/i.test(t.caption));
    if (!tbl) throw new Error('HarmVideoBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source \((?:non-)?thinking\)$/i.test(heading)) open = true;
        else if (/^closed-source$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /^Task-adapted/i.test(raw)) continue;
      const obs = firstNum(r[2]);
      const clip = firstNum(r[3]);
      const beyond = firstNum(r[4]);
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;
      const cleanName = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
      const model = cleanName === 'BCR' ? 'HarmVideoBench-BCR' : guardSnapshot(cleanName);
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model,
        score: avg,
        metrics: {
          ...(obs !== undefined ? { observable: obs } : {}),
          ...(clip !== undefined ? { clipInternal: clip } : {}),
          ...(beyond !== undefined ? { beyondClip: beyond } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
