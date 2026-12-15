import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'sci-mmr',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.11243',
  feed: 'https://arxiv.org/html/2609.11243',
  terms: 'Table 2 from the Sci-MMR paper (arXiv:2609.11243, CC BY 4.0).',
  headline: 'Overall accuracy across 235 multi-hop multimodal scientific reasoning tasks under direct and agentic tool-use settings.',
  stats: {
    easyAcc: { name: 'Easy Accuracy', unit: '%' },
    mediumAcc: { name: 'Medium Accuracy', unit: '%' },
    hardAcc: { name: 'Hard Accuracy', unit: '%' },
    eCov: { name: 'Evidence Coverage', unit: '%' },
    cCov: { name: 'Claim Coverage', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.11243');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Direct Visual Reasoning/i.test(t.caption));
    if (!tbl) throw new Error('Sci-MMR Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let mode = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^Direct\s+Visual\s+Reasoning/i.test(name)) { mode = 'Direct Visual Reasoning'; continue; }
      if (/^Agentic\s+Tool-Use/i.test(name)) { mode = 'Agentic Tool-Use'; continue; }
      if (!mode || /^Model$/i.test(name) || isRefRow(name)) continue;
      const easy = firstNum(r[1]);
      const med = firstNum(r[4]);
      const hard = firstNum(r[7]);
      const overall = firstNum(r[10]);
      const eCov = firstNum(r[11]);
      const cCov = firstNum(r[12]);
      if (overall === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        setting: mode,
        score: overall,
        metrics: {
          ...(easy !== undefined ? { easyAcc: easy } : {}),
          ...(med !== undefined ? { mediumAcc: med } : {}),
          ...(hard !== undefined ? { hardAcc: hard } : {}),
          ...(eCov !== undefined ? { eCov } : {}),
          ...(cCov !== undefined ? { cCov } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
