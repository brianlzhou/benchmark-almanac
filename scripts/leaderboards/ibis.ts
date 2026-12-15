import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1860.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o-2024-11-20': 'GPT-4o (Nov 2024)',
  'GPT-4.1-2025-04-14': 'GPT-4.1',
  'deepseek-v4-pro': 'DeepSeek-V4-Pro',
  'Qwen3-max': 'Qwen3-Max',
};

const board: Leaderboard = {
  benchmark: 'ibis',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1860/',
  feed: FEED,
  terms: 'Table 7 from the IBIS EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean Agentic Mode decision accuracy (%) averaged across Should Visit Page and Should Re-search tasks on IBIS (Table 7), with Observer and Direct Mode controls in stats.',
  parts: {
    visitAgentic: { name: 'Should Visit Page (Agentic Mode)', unit: '%' },
    researchAgentic: { name: 'Should Re-search (Agentic Mode)', unit: '%' },
  },
  stats: {
    visitObserver: { name: 'Should Visit Page (Observer Mode)', unit: '%', better: 'higher' },
    visitDirect: { name: 'Should Visit Page (Direct Mode)', unit: '%', better: 'higher' },
    researchObserver: { name: 'Should Re-search (Observer Mode)', unit: '%', better: 'higher' },
    researchDirect: { name: 'Should Re-search (Direct Mode)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 7:\s*Model performance comparison on IBIS/, /Table 8:/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-]{2,25})\s{2,}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const [va, vo, vd, ra, ro, rd] = m.slice(2, 8).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((va + ra) / 2, 2),
        metrics: {
          visitAgentic: va,
          researchAgentic: ra,
          visitObserver: vo,
          visitDirect: vd,
          researchObserver: ro,
          researchDirect: rd,
        },
      });
    }
    if (rows.length < 7) throw new Error(`IBIS Table 7 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
