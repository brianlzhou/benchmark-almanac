import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'ehrnote-chatqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.15735',
  feed: 'https://arxiv.org/html/2606.15735',
  terms: 'Table 2 from the EHRNote-ChatQA paper (arXiv:2606.15735, CC BY 4.0).',
  headline: 'QA-level paired accuracy requiring both correct clinical answer and evidence grounding.',
  stats: {
    content: { name: 'QA-Level Content Accuracy', unit: '%' },
    source: { name: 'QA-Level Source Grounding Accuracy', unit: '%' },
    samplePaired: { name: 'Sample-Level 0/1 Paired Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.15735');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Main results on EHRNote-ChatQA/i.test(t.caption));
    if (!tbl) throw new Error('EHRNote-ChatQA Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const content = firstNum(r[2]);
      const source = firstNum(r[3]);
      const paired = firstNum(r[4]);
      const samplePaired = firstNum(r[10]);
      if (paired === undefined || content === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: paired,
        metrics: {
          content,
          ...(source !== undefined ? { source } : {}),
          ...(samplePaired !== undefined ? { samplePaired } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
