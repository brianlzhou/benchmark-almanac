import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'video-browsecomp',
  static: 'paper',
  harnesses: 'system',
  reference: ['ReAct Search Agent'],
  url: 'https://arxiv.org/abs/2512.23044',
  feed: 'https://arxiv.org/html/2512.23044',
  terms: 'Table 3 from the Video-BrowseComp paper (arXiv:2512.23044, CC BY 4.0).',
  headline: 'Overall accuracy (OA) on the Video-BrowseComp offline agent evaluation track.',
  stats: {
    recall: { name: 'Cumulative Recall', unit: '%' },
    l1: { name: 'Difficulty L1', unit: '%' },
    l2: { name: 'Difficulty L2', unit: '%' },
    l3: { name: 'Difficulty L3', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2512.23044');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Offline-track performance/i.test(t.caption));
    if (!tbl) throw new Error('Video-BrowseComp Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let framework = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (/react search agent/i.test(name)) { framework = 'ReAct Search Agent'; continue; }
      if (/video agent/i.test(name) && r.slice(1).every((c) => !c)) { framework = 'Video Agent'; continue; }
      if (/video-browser/i.test(name)) { framework = 'Video-Browser'; continue; }
      if (!name || isRefRow(name)) continue;
      const oa = firstNum(r[1]);
      if (oa === undefined) continue;
      const recall = firstNum(r[2]);
      rows.push({
        model: guardSnapshot(name),
        ...(framework ? { harness: framework } : {}),
        score: oa,
        metrics: {
          ...(recall !== undefined ? { recall } : {}),
          ...(firstNum(r[3]) !== undefined ? { l1: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { l2: firstNum(r[4])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { l3: firstNum(r[5])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
