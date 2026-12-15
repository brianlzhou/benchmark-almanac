import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'evoharnessbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.04280',
  feed: 'https://arxiv.org/html/2609.04280',
  terms: 'Table 2 from the EvoHarnessBench paper (arXiv:2609.04280, CC BY 4.0).',
  harnesses: 'system',
  headline: 'Overall pass rate across 517 evolving-tool tasks (EOG and ALE streams) for GPT-5 under ten self-evolving agent harnesses.',
  stats: {
    eogPass: { name: 'EOG Pass Rate (454 tasks)', unit: '%' },
    alePass: { name: 'ALE Pass Rate (63 tasks)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.04280');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /evolving tools/i.test(t.caption));
    if (!tbl) throw new Error('EvoHarnessBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let inRef = false;
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/Task-specific Reference/i.test(name)) { inRef = true; continue; }
      if (/^Frontier Deployment|^Memory-based|^Prompt-based|^Code-based/i.test(name)) { inRef = false; continue; }
      if (inRef || isRefRow(name)) continue;
      const eog = firstNum(r[1]);
      const ale = firstNum(r[5]);
      const overall = firstNum(r[9]);
      if (overall === undefined) continue;
      rows.push({
        model: 'GPT-5',
        harness: name,
        score: overall,
        metrics: {
          ...(eog !== undefined ? { eogPass: eog } : {}),
          ...(ale !== undefined ? { alePass: ale } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
