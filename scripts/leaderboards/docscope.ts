import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'docscope',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.08888',
  feed: 'https://arxiv.org/html/2605.08888',
  terms: 'Table 3 from the DocScope paper (arXiv:2605.08888, CC BY 4.0).',
  headline: 'Overall answer accuracy across all 1,124 questions over 273 full PDF documents on DocScope.',
  parts: {
    answerable: 'Answerable ACC',
    unanswerable: 'Unanswerable ACC',
  },
  stats: {
    pageF1: { name: 'Page Localization F1', unit: '%', better: 'higher' },
    strictGroundingF1: { name: 'Region Grounding Strict F1', unit: '%', better: 'higher' },
    lenientGroundingF1: { name: 'Region Grounding Lenient F1', unit: '%', better: 'higher' },
    factConsistency: { name: 'Fact Consistency', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.08888');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Main results on DocScope/i.test(t.caption));
    if (!tbl) throw new Error('DocScope Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Model|Document Understanding)/i.test(name) || isRefRow(name)) continue;
      const pageF1 = firstNum(r[5]);
      const strictGroundingF1 = firstNum(r[6]);
      const lenientGroundingF1 = firstNum(r[7]);
      const factConsistency = firstNum(r[8]);
      const answerable = firstNum(r[9]);
      const unanswerable = firstNum(r[10]);
      const allAcc = firstNum(r[11]);
      if (allAcc === undefined) continue;
      const mapped = /^Qwen3-VL-(?:235B-A22B|32B|30B-A3B|8B)$/i.test(name)
        ? `${name} (variant unspecified)`
        : guardSnapshot(name);
      rows.push({
        model: mapped,
        score: allAcc,
        metrics: {
          ...(answerable !== undefined ? { answerable } : {}),
          ...(unanswerable !== undefined ? { unanswerable } : {}),
          ...(pageF1 !== undefined ? { pageF1 } : {}),
          ...(strictGroundingF1 !== undefined ? { strictGroundingF1 } : {}),
          ...(lenientGroundingF1 !== undefined ? { lenientGroundingF1 } : {}),
          ...(factConsistency !== undefined ? { factConsistency } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
