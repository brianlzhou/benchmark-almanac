import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  qwen3: 'Qwen3-Embedding-0.6B',
  embeddinggemma: 'EmbeddingGemma-300M',
  'e5-large-instruct': 'multilingual-e5-large-instruct',
  'nomic-v2-moe': 'nomic-embed-text-v2-moe',
  granite: 'granite-embedding-278m-multilingual',
};

const board: Leaderboard = {
  benchmark: 'chemclir-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.23231',
  feed: 'https://arxiv.org/html/2609.23231',
  terms: 'Table 2 from the ChemCLIR-Bench paper (arXiv:2609.23231, CC BY 4.0).',
  headline: 'Mean cross-lingual Recall@10 (scaled to percentage) averaged across Google Patents and EPO chemical patent benchmarks.',
  stats: {
    gpCross: { name: 'Google Patents Cross-Lingual R@10', unit: '%' },
    epoCross: { name: 'EPO Cross-Lingual R@10', unit: '%' },
    gpSame: { name: 'Google Patents Monolingual R@10', unit: '%' },
    epoSame: { name: 'EPO Monolingual R@10', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.23231');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Recall@10/i.test(t.caption));
    if (!tbl) throw new Error('ChemCLIR-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const gpSame = firstNum(r[2]);
      const gpCross = firstNum(r[3]);
      const epoSame = firstNum(r[4]);
      const epoCross = firstNum(r[5]);
      if (gpCross === undefined || epoCross === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round(((gpCross + epoCross) / 2) * 100, 1),
        metrics: {
          gpCross: round(gpCross * 100, 1),
          epoCross: round(epoCross * 100, 1),
          ...(gpSame !== undefined ? { gpSame: round(gpSame * 100, 1) } : {}),
          ...(epoSame !== undefined ? { epoSame: round(epoSame * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
