import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.523/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.523.pdf';

const MODEL_MAP: Record<string, string> = {
  'Claude-Opus-4.6': 'Claude Opus 4.6',
  'GPT-5.5': 'GPT-5.5',
  'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
  'Kimi-K2.6': 'Kimi K2.6',
  'Gemini-3.1-Pro-Preview': 'Gemini 3.1 Pro',
  'Qwen3.6-Plus': 'Qwen3.6-Plus',
};

const board: Leaderboard = {
  benchmark: 'mmg2skill-bench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 1 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  parts: {
    gui: { name: 'GUI', group: 'Domain', note: 'OSWorld GUI control success rate (%) from Table 1.' },
    game: { name: 'Game', group: 'Domain', note: 'Open-ended gameplay success rate (%) from Table 1.' },
    strategy: { name: 'Strategy', group: 'Domain', note: 'Strategic card play (Doudizhu and Mahjong) success rate (%) from Table 1.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /GUI \(%\)\s+Game \(%\)\s+Strategy \(%\)\s+Avg \(%\)/i, /Table\s+1:\s+Main results across the three MMG2Skill-Bench domains/i, 5000);

    const rows: LeaderboardRow[] = [];
    for (const line of t1Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Claude-Opus-4\.6|GPT-5\.5|Claude-Sonnet-4\.6|Kimi-K2\.6|Gemini-3\.1-Pro-Preview|Qwen3\.6-Plus)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = MODEL_MAP[m[1]] ?? m[1];
      const n = m[2].trim().split(/\s+/).map(Number);
      // [guiVan, guiRG, guiMMG, gameVan, gameRG, gameMMG, stratVan, stratRG, stratMMG, avgVan, avgRG, avgMMG]
      rows.push({
        model,
        score: n[9],
        metrics: { gui: n[0], game: n[3], strategy: n[6] },
      });
      rows.push({
        model,
        harness: 'Raw Guide',
        score: n[10],
        metrics: { gui: n[1], game: n[4], strategy: n[7] },
      });
      rows.push({
        model,
        harness: 'MMG2Skill',
        score: n[11],
        metrics: { gui: n[2], game: n[5], strategy: n[8] },
      });
    }

    if (rows.length !== 18) {
      throw new Error(`mmg2skill-bench: expected 18 rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
