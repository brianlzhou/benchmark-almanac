import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1816.pdf';

// Table 1 explicitly provides exact API IDs and release dates for all five evaluated models.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-11-20',
  'GPT-4o mini': 'gpt-4o-mini-2024-07-18',
  'Gemma-3-27b-it': 'gemma-3-27b-it',
  'Qwen3-32B': 'Qwen3-32B',
  'Llama-4-Scout-17B-16E-Instruct': 'Llama-4-Scout-17B-16E-Instruct',
};

const board: Leaderboard = {
  benchmark: 'newsagent',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1816/',
  feed: FEED,
  terms: 'Tables 1 and 2 from the NEWSAGENT Findings of ACL 2026 paper (2026.findings-acl.1816, ACL Anthology, CC BY 4.0).',
  headline: 'Mean function-operation F1 (0 to 1) averaged across Searching F1 and Editing F1 under 1-step and 2-step execution settings from Table 2, with Searching and Editing F1 in parts and precision and recall in stats.',
  parts: {
    searchF1: { name: 'Searching F1', unit: 'score' },
    editF1: { name: 'Editing F1', unit: 'score' },
  },
  stats: {
    searchPrec: { name: 'Searching Precision', unit: 'score', better: 'higher' },
    searchRec: { name: 'Searching Recall', unit: 'score', better: 'higher' },
    editPrec: { name: 'Editing Precision', unit: 'score', better: 'higher' },
    editRec: { name: 'Editing Recall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 2:\s*Precision, Recall, and F1 scores for searching and editing/,
      /Figure 3:|4\.2\s+/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:(?:0\.\d{3}|[–-])(?:\s+(?:0\.\d{3}|[–-])){11}))\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw) || /^Rule-Based$/i.test(raw)) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 12) continue;
      const numAt = (i: number) => (/^[–-]$/.test(toks[i]) ? undefined : Number(toks[i]));
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);

      // Searching 1-step (0,1,2), Searching 2-step (3,4,5), Editing 1-step (6,7,8), Editing 2-step (9,10,11)
      const s1F1 = numAt(2);
      const e1F1 = numAt(8);
      if (s1F1 !== undefined && e1F1 !== undefined) {
        rows.push({
          model,
          setting: '1-step',
          score: round((s1F1 + e1F1) / 2, 3),
          metrics: {
            searchF1: s1F1,
            editF1: e1F1,
            searchPrec: numAt(0)!,
            searchRec: numAt(1)!,
            editPrec: numAt(6)!,
            editRec: numAt(7)!,
          },
        });
      }

      const s2F1 = numAt(5);
      const e2F1 = numAt(11);
      if (s2F1 !== undefined && e2F1 !== undefined) {
        rows.push({
          model,
          setting: '2-step',
          score: round((s2F1 + e2F1) / 2, 3),
          metrics: {
            searchF1: s2F1,
            editF1: e2F1,
            searchPrec: numAt(3)!,
            searchRec: numAt(4)!,
            editPrec: numAt(9)!,
            editRec: numAt(10)!,
          },
        });
      }
    }
    if (rows.length < 8) throw new Error('NEWSAGENT Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
