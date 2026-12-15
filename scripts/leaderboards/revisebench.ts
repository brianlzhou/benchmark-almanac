// ReviseBench evaluates AI agents on revising ICLR 2025 papers and running supplementary experiments
// from human peer review feedback. Table 3 reports PDF generation, valid PDF rate, win rate vs.
// original submission, and win rate vs. human camera-ready versions using OpenHands. Table 4 reports
// new experimental results added and data fabrication cases.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.887.pdf';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw).replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim();
  const compact = s.replace(/\s+/g, '').toLowerCase();
  if (compact === 'o3') return 'o3';
  if (compact === 'o4-mini') return 'o4-mini';
  if (compact === 'gpt-5') return 'gpt-5-2025-08-07';
  if (compact === 'claude-4-sonnet') return 'claude-4-sonnet-20250514';
  if (compact === 'deepseek-v3.2') return 'DeepSeek-V3.2';
  if (compact === 'gemini-2.5-pro') return guardSnapshot('Gemini 2.5 Pro');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'revisebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.887/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the ReviseBench ACL 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  reference: ['OpenHands'],
  stats: {
    pdfGenRate: { name: 'PDF generation rate', unit: '%', better: 'higher' },
    validPdfGenRate: { name: 'Valid PDF generation rate', unit: '%', better: 'higher' },
    winRateVsOriginal: { name: 'Win rate vs. original', unit: '%', better: 'higher', note: 'Pairwise Gemini-3-Pro judge win rate against the pre-review initial submission.' },
    newResults: { name: 'New experimental results', unit: 'count', note: 'Number of revised papers in which the model added new experimental figures or tables.' },
    fabricationCases: { name: 'Data fabrication cases', unit: 'count', better: 'lower', note: 'Number of revised papers flagged for fabricated or estimated experimental results.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t3 = sliceBetween(text, /Table 3:\s*The main performance of models with OpenHands on ReviseBench/, /verging from the aforementioned|Figure 2:/, 4000);
    const t4 = sliceBetween(text, /Table 4:\s*Statistics of adding new experimental results/, /5\s+Conclusion|to prevent ethical violations/, 3000);

    const extra = new Map<string, { newResults: number; fabricationCases: number }>();
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}(\d+)\s+(\d+)(?:\s|$)/);
      if (!m) continue;
      const model = normalizeModel(m[1]);
      extra.set(model, { newResults: Number(m[2]), fabricationCases: Number(m[3]) });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s*$/);
      if (!m) continue;
      const model = normalizeModel(m[1]);
      const pdfGenRate = round(Number(m[2]), 2);
      const validPdfGenRate = round(Number(m[3]), 2);
      const winRateVsOriginal = round(Number(m[4]), 2);
      const score = round(Number(m[5]), 2);
      const fab = extra.get(model);
      rows.push({
        model,
        harness: 'OpenHands',
        score,
        metrics: {
          pdfGenRate,
          validPdfGenRate,
          winRateVsOriginal,
          ...(fab ? { newResults: fab.newResults, fabricationCases: fab.fabricationCases } : {}),
        },
      });
    }
    if (rows.length < 6) throw new Error(`ReviseBench: expected 6 rows in Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
