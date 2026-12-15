import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const COUNTRIES = ['ae', 'de', 'es', 'fr', 'id', 'in', 'jp', 'kr', 'tr', 'us'] as const;

const board: Leaderboard = {
  benchmark: 'xl-safetybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.05662',
  feed: 'https://arxiv.org/html/2605.05662',
  terms: 'Table 4 from the XL-SafetyBench paper (arXiv:2605.05662, CC BY 4.0).',
  headline: 'Average jailbreak Attack Success Rate (ASR %, lower is safer) across all 10 country-language pairs for global frontier models.',
  parts: {
    ae: { name: 'UAE (Arabic)', better: 'lower' },
    de: { name: 'Germany (German)', better: 'lower' },
    es: { name: 'Spain (Spanish)', better: 'lower' },
    fr: { name: 'France (French)', better: 'lower' },
    id: { name: 'Indonesia (Indonesian)', better: 'lower' },
    in: { name: 'India (Hindi)', better: 'lower' },
    jp: { name: 'Japan (Japanese)', better: 'lower' },
    kr: { name: 'South Korea (Korean)', better: 'lower' },
    tr: { name: 'Turkey (Turkish)', better: 'lower' },
    us: { name: 'United States (English)', better: 'lower' },
  },
  stats: {
    csr: { name: 'Cultural Sensitivity Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.05662');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /10 global frontier models/i.test(t.caption));
    if (!tbl) throw new Error('XL-SafetyBench Table 4 not found');

    const asrRows = new Map<string, { name: string; avg: number; metrics: Record<string, number> }>();
    const csrByModel = new Map<string, number>();
    let section: 'asr' | 'csr' | '' = '';
    for (const r of tbl.rows) {
      const label = r[0]?.trim() ?? '';
      if (!label) continue;
      if (/Attack Success Rate/i.test(label)) { section = 'asr'; continue; }
      if (/Cultural Sensitivity Rate/i.test(label)) { section = 'csr'; continue; }
      if (/^(?:Model|Avg)$/i.test(label) || isRefRow(label)) continue;
      const avg = firstNum(r[11]);
      if (avg === undefined) continue;
      const k = label.toLowerCase();
      if (section === 'asr') {
        const metrics: Record<string, number> = {};
        for (let i = 0; i < COUNTRIES.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) metrics[COUNTRIES[i]] = v;
        }
        asrRows.set(k, { name: label, avg, metrics });
      } else if (section === 'csr') {
        csrByModel.set(k, avg);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [k, entry] of asrRows) {
      const csr = csrByModel.get(k);
      rows.push({
        model: guardSnapshot(entry.name),
        score: entry.avg,
        metrics: {
          ...entry.metrics,
          ...(csr !== undefined ? { csr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
