import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.1266.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw.replace(/\s*\([^)]*\)\s*$/, ''));
  if (/^Gemini-2\.5-Pro-Thinking$/i.test(s)) return 'Gemini 2.5 Pro Thinking (snapshot unspecified)';
  if (/^Llama-4-Maverick-17B$/i.test(s)) return 'Llama-4-Maverick';
  if (/^Llama-4-Scout-17B$/i.test(s)) return 'Llama-4-Scout';
  if (/^Llama-3\.2-90B-Vision$/i.test(s)) return 'Llama-3.2-90B-Vision-Instruct';
  if (/^Llama-3\.2-11B-Vision$/i.test(s)) return 'Llama-3.2-11B-Vision-Instruct';
  if (/^Qwen2\.5-VL-(7B|32B|72B)$/i.test(s)) return `${s}-Instruct`;
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'procvqa',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.1266/',
  feed: FEED,
  terms: 'Table 1 from the ProcVQA Findings of EMNLP 2025 paper (2025.findings-emnlp.1266, ACL Anthology, CC BY 4.0).',
  headline: 'Equal-weighted mean of VQA accuracy (average of Single-Hop and Multi-Hop) and VDE accuracy (average of Low, Medium, and High structural complexity) from Table 1.',
  parts: {
    vqaSingle: { name: 'VQA Single-Hop', group: 'Task' },
    vqaMulti: { name: 'VQA Multi-Hop', group: 'Task' },
    vdeLow: { name: 'VDE Low Complexity', group: 'Task' },
    vdeMed: { name: 'VDE Medium Complexity', group: 'Task' },
    vdeHigh: { name: 'VDE High Complexity', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /VQA Task\s*\(Acc\.\s*%\s*\)\s+VDE Task/, /Table 1:\s*Model performance comparison across two tasks in ProcVQA/i, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:Proprietary|Open Source)?\s*([A-Za-z0-9._-]+(?:\s+[A-Za-z0-9._-]+)?\s*\([^)]+\))\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const [sHop, mHop, vLow, vMed, vHigh] = m.slice(2, 7).map(Number);
      const vqaAvg = (sHop + mHop) / 2;
      const vdeAvg = (vLow + vMed + vHigh) / 3;
      const score = round((vqaAvg + vdeAvg) / 2, 2);
      rows.push({
        model: mapModel(m[1]),
        score,
        metrics: {
          vqaSingle: round(sHop, 2),
          vqaMulti: round(mHop, 2),
          vdeLow: round(vLow, 2),
          vdeMed: round(vMed, 2),
          vdeHigh: round(vHigh, 2),
        },
      });
    }
    if (rows.length !== 21) throw new Error(`procvqa: expected 21 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
