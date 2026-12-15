import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2018.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.4 nano': 'GPT-5.4 nano',
  'Claude Haiku 4.5': 'Claude Haiku 4.5',
  'Gemini 3.1 Flash Lite': 'Gemini 3.1 Flash-Lite',
  'GPT-5.4 mini': 'GPT-5.4 mini',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'Gemini 3.1 Flash': 'Gemini 3.1 Flash',
  'GPT-5.4': 'GPT-5.4',
  'Claude Opus 4.6': 'Claude Opus 4.6',
  'Gemini 3.1 Pro Preview': 'Gemini 3.1 Pro Preview',
};

const board: Leaderboard = {
  benchmark: 'conformweb',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2018/',
  feed: FEED,
  terms: 'Table 2 Panel B from the ConformWeb EMNLP 2026 paper (2026.emnlp-main.2018, ACL Anthology, CC BY 4.0).',
  parts: {
    tierA: { name: 'Tier A', group: 'Complexity Tier', unit: '%' },
    tierB: { name: 'Tier B', group: 'Complexity Tier', unit: '%' },
    tierC: { name: 'Tier C', group: 'Complexity Tier', unit: '%' },
    tierD: { name: 'Tier D', group: 'Complexity Tier', unit: '%' },
  },
  stats: {
    scenarioPass: { name: 'Scenario Pass Rate', unit: '%', better: 'higher' },
    stepPass: { name: 'Step Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Panel B:\s*model-level conformance/, /The backend-backed setting|Table 3:/, 4000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Mini|Turbo|Frontier)\s+)?([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}\d+\/\d+\s*\((\d+(?:\.\d+)?)%\)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+\d+\/\d+\s*\((\d+(?:\.\d+)?)%\)\s+\d+\/\d+\s*\((\d+(?:\.\d+)?)%\)\s+\d+\/\d+\s*\((\d+(?:\.\d+)?)%\)\s+\d+\/\d+\s*\((\d+(?:\.\d+)?)%\)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/aggregate$/i.test(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round(Number(m[2]), 1),
        metrics: {
          scenarioPass: round(Number(m[3]), 1),
          stepPass: round(Number(m[4]), 1),
          tierA: round(Number(m[5]), 1),
          tierB: round(Number(m[6]), 1),
          tierC: round(Number(m[7]), 1),
          tierD: round(Number(m[8]), 1),
        },
      });
    }

    if (rows.length < 9) throw new Error(`conformweb: expected 9 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
