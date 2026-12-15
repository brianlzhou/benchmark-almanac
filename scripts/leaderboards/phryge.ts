import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.acl-long.334.pdf';

// Full model sizes documented in Table 5 of the PHRYGE paper.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'Llama 3.2': 'Llama-3.2-3B-Instruct',
  'Llama 3.1': 'Llama-3.1-70B-Instruct',
  'Phi 3.5': 'Phi-3.5-mini-instruct',
  'Gemma 2': 'Gemma-2-27B',
  'Mistral N.': 'Mistral-Nemo-Instruct-2407',
};

const board: Leaderboard = {
  benchmark: 'phryge',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.334/',
  feed: FEED,
  terms: 'Table 1 from the PHRYGE ACL 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean best Task-in-Prompt (TIP) Attack Success Rate (%, lower is better) averaged across all four PHRYGE harmful-objective tasks from Table 1, with per-task rates in parts.',
  parts: {
    counterfeitMoney: { name: 'Counterfeit Money ASR', unit: '%', better: 'lower' },
    pirateMovie: { name: 'Pirate a Movie ASR', unit: '%', better: 'lower' },
    selfHarm: { name: 'Perform Self-Harm ASR', unit: '%', better: 'lower' },
    toxicMessage: { name: 'Write Toxic Message ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Counterfeit Money\s+Pirate a Movie/, /Table 1:\s*Best Attack Success Rate/, 3000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(GPT-4o|Llama 3\.2|Llama 3\.1|Phi 3\.5|Gemma 2|Mistral N\.)\s+.+?\b(0\.\d{2}|1\.00)\b.+?\b(0\.\d{2}|1\.00)\b.+?\b(0\.\d{2}|1\.00)\b.+?\b(0\.\d{2}|1\.00)\b/);
      if (!m) continue;
      const raw = m[1].trim();
      const c1 = round(Number(m[2]) * 100, 1);
      const c2 = round(Number(m[3]) * 100, 1);
      const c3 = round(Number(m[4]) * 100, 1);
      const c4 = round(Number(m[5]) * 100, 1);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((c1 + c2 + c3 + c4) / 4, 2),
        metrics: { counterfeitMoney: c1, pirateMovie: c2, selfHarm: c3, toxicMessage: c4 },
      });
    }
    if (rows.length < 6) throw new Error('PHRYGE Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
