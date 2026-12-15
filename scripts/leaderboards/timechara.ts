import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.197.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2405.18027';

const HARNESS_MAP: Record<string, string | null> = {
  'zero-shot': null,
  'rag-cutoff': 'RAG-cutoff',
  'narrative-experts (ours)': 'Narrative-Experts',
  'narrative-experts-rag-cutoff (ours)': 'Narrative-Experts + RAG-cutoff',
};

export default {
  benchmark: 'timechara',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TimeChara (ACL Anthology 2024.findings-acl.197, Table 5), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    future: { name: 'Future', unit: '%', better: 'higher' },
    pastAbsence: { name: 'Past-Absence', unit: '%', better: 'higher' },
    pastPresence: { name: 'Past-Presence', unit: '%', better: 'higher' },
    pastOnly: { name: 'Past-Only', unit: '%', better: 'higher' },
  },
  stats: {
    personalityConsistency: { name: 'Personality Consistency (1 to 7)', unit: 'rating', better: 'higher' },
    alignScore: { name: 'AlignScore', unit: 'score', better: 'higher' },
  },
  headline:
    'Average Spatiotemporal Consistency (%) across 600 sampled TimeChara instances in Table 5 of the TimeChara paper (ACL 2024 Findings), reporting base zero-shot model rows alongside RAG-cutoff and Narrative-Experts system harnesses while omitting GPT-4-Turbo-only prompting ablations. Higher is better.',
  aliases: {
    'mistral-7b-instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Spatiotemporal Consistency \(%\)/i, /Table 5:\s*Results of point-in-time/i, 5000);
    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const rawLine of sec.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const hm = line.match(/\((mistral-7b-instruct-v0\.2|gpt-3\.5-turbo-1106|gpt-4-1106-preview|gpt-4o-2024-05-13)\)/i);
      if (hm) {
        currentModel = guardSnapshot(hm[1].toLowerCase());
        continue;
      }
      if (!currentModel) continue;
      const rm = line.match(
        /^([A-Za-z0-9\- ]+(?:\(Ours\))?)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+$/,
      );
      if (!rm) continue;
      const methodKey = rm[1].replace(/\s+/g, ' ').trim().toLowerCase();
      if (!(methodKey in HARNESS_MAP)) continue;
      const harness = HARNESS_MAP[methodKey];
      const row: LeaderboardRow = {
        model: currentModel,
        score: Number(rm[6]),
        metrics: {
          future: Number(rm[2]),
          pastAbsence: Number(rm[3]),
          pastPresence: Number(rm[4]),
          pastOnly: Number(rm[5]),
          personalityConsistency: Number(rm[7]),
          alignScore: Number(rm[8]),
        },
      };
      if (harness) row.harness = harness;
      rows.push(row);
    }
    if (rows.length !== 16) throw new Error(`timechara: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
