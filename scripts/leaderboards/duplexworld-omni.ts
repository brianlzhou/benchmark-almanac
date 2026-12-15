import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'duplexworld-omni',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.14354',
  feed: 'https://arxiv.org/html/2612.14354',
  terms: 'Table 3 from the DuplexWorld-Omni paper (arXiv:2612.14354, CC BY 4.0).',
  headline: 'Full 3-stage task completion pass@1 across 360 full-duplex audio-visual tool-use tasks.',
  stats: {
    passAt3: { name: 'Task Pass@3', unit: '%' },
    stage1: { name: 'Stage 1+ Completion', unit: '%' },
    stage2: { name: 'Stage 2+ Completion', unit: '%' },
    tor2: { name: 'Turn-Taking TOR@2', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.14354');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Main Results on DuplexWorld-Omni/i.test(t.caption));
    if (!tbl) throw new Error('DuplexWorld-Omni Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (/no audio baseline/i.test(raw) && r.slice(1).every((c) => !c)) { section = 'Text + Vision'; continue; }
      if (/no vision baseline/i.test(raw) && r.slice(1).every((c) => !c)) { section = 'Audio-only'; continue; }
      if (/cascaded baselines/i.test(raw) && r.slice(1).every((c) => !c)) { section = 'Cascaded'; continue; }
      if (/full-duplex audio-visual/i.test(raw) && r.slice(1).every((c) => !c)) { section = 'Full-Duplex'; continue; }
      if (!raw || /baselines metrics/i.test(raw) || isRefRow(raw)) continue;
      const s1 = firstNum(r[1]);
      const s2 = firstNum(r[2]);
      const p1 = firstNum(r[3]);
      const p3 = firstNum(r[4]);
      if (p1 === undefined || s1 === undefined) continue;
      const cleanName = raw
        .replace(/^(?:Text \+ Vision Baseline|Audio-only Baseline|Closed Cascaded Baseline|Open Cascaded Baseline)\s+/i, '')
        .trim();
      rows.push({
        model: guardSnapshot(cleanName),
        ...(section && section !== 'Full-Duplex' ? { setting: section } : {}),
        score: p1,
        metrics: {
          stage1: s1,
          ...(s2 !== undefined ? { stage2: s2 } : {}),
          ...(p3 !== undefined ? { passAt3: p3 } : {}),
          ...(firstNum(r[5]) !== undefined ? { tor2: firstNum(r[5])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
