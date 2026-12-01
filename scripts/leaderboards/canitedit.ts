// CanItEdit (Cassano et al., 2024): arXiv HTML Table 5 reports pass@1 (%) and ExcessCode on
// Descriptive and Lazy editing instructions across 19 closed and open code models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperTables } from '../lib/boards/arxiv-throttled.ts';
import { num } from '../lib/html.ts';

const URL = 'https://arxiv.org/html/2312.12450';

function parseMean(cell: string): number | undefined {
  const m = cell.trim().match(/^(-?\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : undefined;
}

function parseParamsB(size: string): number | undefined {
  const m = size.trim().match(/^(\d+(?:\.\d+)?)\s*b$/i);
  if (m) return Number(m[1]);
  if (/^8x7b$/i.test(size.trim())) return 46.7;
  return undefined;
}

const board: Leaderboard = {
  benchmark: 'canitedit',
  static: 'paper',
  url: URL,
  feed: `${URL} (Table 5 Descriptive pass@1)`,
  terms: PAPER_TERMS,
  headline: 'Pass@1 (%) on CanItEdit Descriptive instructions from Table 5 of the CanItEdit paper, with Lazy pass@1 in parts and ExcessCode in stats.',
  aliases: {
    'GPT-4': 'gpt-4-jun-2023',
    'GPT-3.5-Turbo': 'gpt-3-5-turbo-nov-2023',
    'CodeLlama-Instruct 70b': 'codellama-70b-instruct',
    'Mixtral-Instruct 8x7b': 'mixtral-8x7b',
    'DeepSeekCoder-Instruct 33b': 'deepseek-coder-33b',
    'CodeLlama-Instruct 34b': 'codellama-34b-instruct',
    'StarCoder2 15b': 'starcoder-2-15b',
    'DeepSeekCoder-Instruct 6.7b': 'deepseek-coder-6-7b',
    'DeepSeekCoder-Instruct 1.3b': 'deepseek-coder-1-3b',
  },
  parts: {
    lazyPass1: 'Lazy pass@1',
  },
  stats: {
    descriptiveExcessCode: { name: 'Descriptive ExcessCode', unit: 'score', better: 'lower' },
    lazyExcessCode: { name: 'Lazy ExcessCode', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = await paperTables(URL);
    const t = ts.find(
      (tbl) => tbl[0]?.some((c) => c.text === 'Descriptive') && tbl[0]?.some((c) => c.text === 'Lazy') && tbl.length >= 20,
    );
    if (!t) throw new Error('CanItEdit Table 5 missing');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 6) continue;
      const baseName = r[0].text.trim();
      const size = r[1].text.trim();
      const descPass = num(r[2].text);
      if (!baseName || descPass === undefined) continue;
      const model = size && size !== '—' && size !== '-' ? `${baseName} ${size}` : baseName;
      const params = parseParamsB(size);
      const metrics: Record<string, number> = {};
      const descEc = parseMean(r[3].text);
      const lazyPass = num(r[4].text);
      const lazyEc = parseMean(r[5].text);
      if (lazyPass !== undefined) metrics.lazyPass1 = lazyPass;
      if (descEc !== undefined) metrics.descriptiveExcessCode = descEc;
      if (lazyEc !== undefined) metrics.lazyExcessCode = lazyEc;
      rows.push({
        model,
        score: descPass,
        ...(params !== undefined ? { params } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Expected at least 15 CanItEdit Table 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
