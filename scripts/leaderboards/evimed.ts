import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1372.pdf';

// Section 5.1 specifies Llama-3.1-8B-Instruct
const MODEL_MAP: Record<string, string> = {
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'DeepSeek-v3.2': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'evimed',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1372/',
  feed: FEED,
  terms: 'Table 2 from the EviMed Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean interactive diagnostic success rate (%) averaged across all five clinical datasets in EviMed (Table 2), with per-dataset interactive success rates in parts and mean Information Coverage Rate and static upper bound in stats.',
  parts: {
    clinicalBench: { name: 'ClinicalBench SR', unit: '%' },
    derm: { name: 'Derm SR', unit: '%' },
    diagnosisArena: { name: 'DiagnosisArena SR', unit: '%' },
    medqa: { name: 'MedQA SR', unit: '%' },
    rareArena: { name: 'RareArena SR', unit: '%' },
  },
  stats: {
    icr: { name: 'Mean Information Coverage Rate (ICR)', unit: '%', better: 'higher' },
    staticUbSr: { name: 'Mean Static Upper Bound SR', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Static Upper Bound vs\./, /Table 3:\s*Comparison of representative/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.-]{2,22}?)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\([^)]+\)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\([^)]+\)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\([^)]+\)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\([^)]+\)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\([^)]+\)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const vals = m.slice(2, 17).map(Number);
      const ubs = [vals[0], vals[3], vals[6], vals[9], vals[12]];
      const icrs = [vals[1], vals[4], vals[7], vals[10], vals[13]];
      const srs = [vals[2], vals[5], vals[8], vals[11], vals[14]];
      const mean = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: mean(srs),
        metrics: {
          clinicalBench: srs[0],
          derm: srs[1],
          diagnosisArena: srs[2],
          medqa: srs[3],
          rareArena: srs[4],
          icr: mean(icrs),
          staticUbSr: mean(ubs),
        },
      });
    }
    if (rows.length < 10) throw new Error(`EviMed Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
