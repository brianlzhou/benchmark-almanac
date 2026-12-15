import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'dseffi-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.30248',
  feed: 'https://arxiv.org/html/2608.30248',
  terms: 'Table 2 from the DSEffi-Bench paper (arXiv:2608.30248, CC BY 4.0).',
  headline: 'Overall functional pass rate across 1,000 data-science code generation tasks at T=0.0, with normalized Beyond efficiency scores in stats.',
  aliases: {
    'Devstral-2-123B': 'devstral-2',
  },
  parts: {
    numpy: 'NumPy',
    pandas: 'Pandas',
    pytorch: 'PyTorch',
    scipy: 'SciPy',
    polars: 'Polars',
    others: 'Others',
  },
  stats: {
    beyond: { name: 'Overall Beyond Efficiency', unit: '%', better: 'higher' },
    beyondGivenPass: { name: 'Beyond Given Pass (B|P)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.30248');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Model performance on DSEffi-Bench/i.test(t.caption));
    if (!tbl) throw new Error('DSEffi-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || /^(?:Closed Frontier|Open Frontier|Open Coder|Human)/i.test(raw) || isRefRow(raw)) continue;
      const pass = firstNum(r[1]);
      if (pass === undefined) continue;
      const beyond = firstNum(r[2]);
      const bgp = firstNum(r[3]);
      const numpy = firstNum(r[4]);
      const pandas = firstNum(r[6]);
      const pytorch = firstNum(r[8]);
      const scipy = firstNum(r[10]);
      const polars = firstNum(r[12]);
      const others = firstNum(r[14]);
      const name = raw.replace(/397B\/A17B/i, '397B-A17B');
      rows.push({
        model: guardSnapshot(name),
        score: pass,
        metrics: {
          ...(beyond !== undefined ? { beyond } : {}),
          ...(bgp !== undefined ? { beyondGivenPass: bgp } : {}),
          ...(numpy !== undefined ? { numpy } : {}),
          ...(pandas !== undefined ? { pandas } : {}),
          ...(pytorch !== undefined ? { pytorch } : {}),
          ...(scipy !== undefined ? { scipy } : {}),
          ...(polars !== undefined ? { polars } : {}),
          ...(others !== undefined ? { others } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
