import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.18026';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === '4o-mini') return guardSnapshot('GPT-4o-mini');
  if (s === '4o') return guardSnapshot('GPT-4o');
  if (s === '5-mini') return 'GPT-5-mini';
  if (s === '5') return 'GPT-5';
  return s;
}

export default {
  benchmark: 'commonlid',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CommonLID (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    afroF1: { name: 'Afro (294 Languages) F1', group: 'Subsets', unit: '%', better: 'higher' },
    coreF1: { name: 'Core (76 Languages) F1', group: 'Subsets', unit: '%', better: 'higher' },
  },
  stats: {
    highCovFpr: { name: 'High-Coverage FPR', unit: '%', better: 'lower' },
    afroFpr: { name: 'Afro FPR', unit: '%', better: 'lower' },
    coreFpr: { name: 'Core FPR', unit: '%', better: 'lower' },
  },
  headline:
    'Macro F1 (%) across all 1,351 high-coverage language varieties in CommonLID from Table 3 of arXiv:2601.18026, with Afro (294 languages) and Core (76 languages) F1 in parts and false positive rates in stats. Higher is better. Undated GPT-4o and GPT-4o-mini are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-5-mini': 'gpt-5-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find((tbl) => tbl.rows.some((r) => /GlotLID/i.test(r.join(' ')) && tbl.rows.some((x) => /1351 langs/i.test(x.join(' ')))));
    if (!t) throw new Error('commonlid: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      if (r.length < 7) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^OpenAI GPT/i.test(raw)) continue;
      const f1 = firstNum(r[1]);
      const fpr = firstNum(r[2]);
      const afroF1 = firstNum(r[3]);
      const afroFpr = firstNum(r[4]);
      const coreF1 = firstNum(r[5]);
      const coreFpr = firstNum(r[6]);
      if (
        f1 === undefined ||
        fpr === undefined ||
        afroF1 === undefined ||
        afroFpr === undefined ||
        coreF1 === undefined ||
        coreFpr === undefined
      ) {
        continue;
      }
      rows.push({
        model: mapModel(raw),
        score: f1,
        metrics: {
          afroF1,
          coreF1,
          highCovFpr: fpr,
          afroFpr,
          coreFpr,
        },
      });
    }
    if (rows.length !== 5) throw new Error(`commonlid: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
