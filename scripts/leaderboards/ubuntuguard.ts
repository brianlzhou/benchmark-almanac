import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.12696';

const MODEL_MAP: Record<string, string> = {
  'Llama Guard-3 (8B)': 'Llama Guard 3 8B',
  'gpt-oss-safeguard (20B)': 'gpt-oss-safeguard-20b',
  'gpt-oss-safeguard (120B)': 'gpt-oss-safeguard-120b',
  'Llama-3.1 (8B)': 'Llama-3.1-8B-Instruct',
  'gpt-oss-20b (20B)': 'gpt-oss-20b',
  'Llama-3.3 (70B)': 'Llama-3.3-70B-Instruct',
  'gpt-oss-120b (120B)': 'gpt-oss-120b',
  'DeepSeek-3.1 (671B)': 'DeepSeek-V3.1',
};

export default {
  benchmark: 'ubuntuguard',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UbuntuGuard (arXiv:${ARXIV}, CC BY 4.0) HTML Table 4.`,
  headline: 'UbuntuGuard full African-language localization F1 score (%) across guardian and general models from Table 4, with English baseline and cross-lingual F1 in stats.',
  stats: {
    englishF1: { name: 'English Baseline F1', unit: '%', better: 'higher' },
    crossLingualF1: { name: 'Cross-lingual F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /UbuntuGuard/i.test(x.caption));
    if (!t) throw new Error('ubuntuguard: Table 4 not found');
    const rows: LeaderboardRow[] = [];
    let category = '';
    for (const r of t.rows.slice(1)) {
      if (r[0]) category = r[0];
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const fullLoc = firstNum(r[4]);
      if (fullLoc === undefined) continue;
      const metrics: Record<string, number> = {};
      const en = firstNum(r[2]); if (en !== undefined) metrics.englishF1 = round(en, 2);
      const cl = firstNum(r[3]); if (cl !== undefined) metrics.crossLingualF1 = round(cl, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(fullLoc, 2),
        ...(category === 'Open Source Models' ? { open: true } : {}),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`ubuntuguard: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
