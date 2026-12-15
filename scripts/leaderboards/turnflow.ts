import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.825.pdf';

const MODEL_MAP: Record<string, string> = {
  'ANTH-O-4.6': 'Claude Opus 4.6',
  'GDM-3.1-Pro': 'Gemini 3.1 Pro',
  'OAI-5.4-mini': 'GPT-5.4 Mini',
  'OAI-5.5': 'GPT-5.5',
  'Qwen-3-30B': 'Qwen3-30B-A3B',
  'Qwen-3-4B': 'Qwen3-4B',
  'Qwen3.6-Plus': 'Qwen 3.6 Plus',
};

const board: Leaderboard = {
  benchmark: 'turnflow',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.825/',
  feed: FEED,
  terms: 'Table 2 from the TurnFlow Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Aggregate multi-turn scenario pass rate across all five interactive challenge categories.',
  parts: {
    stateful: 'Stateful Multi-Constraint Following',
    scope: 'Scope Creep',
    collision: 'Constraint Collision',
    override: 'Preference Override',
    goalShift: 'Goal Shift',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Stateful\s+Scope\s+Collision/,
      /Table 2:\s*Multi-turn pass rates/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:[A-Z]{1,2}\s+)?([A-Za-z][A-Za-z0-9.\-]+)\s{2,}(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: Number(m[7]),
        metrics: {
          stateful: Number(m[2]),
          scope: Number(m[3]),
          collision: Number(m[4]),
          override: Number(m[5]),
          goalShift: Number(m[6]),
        },
      });
    }
    return rows;
  },
};

export default board;
