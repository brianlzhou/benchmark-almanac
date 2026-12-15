import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'remp',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.602/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.602.pdf',
  terms: 'Table 3 from the REMP paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall mean score (1 to 5 scale) across persona consistency, emotional consistency, memory integrity, and relational continuity.',
  stats: {
    personaConsistency: { name: 'Persona Consistency', unit: 'score' },
    emotionalConsistency: { name: 'Emotional Consistency', unit: 'score' },
    memoryIntegrity: { name: 'Memory Integrity', unit: 'score' },
    relationalContinuity: { name: 'Relational Continuity', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Persona\s+Emotional\s+Memory\s+Relational/, /Table 3:\s*Main results across four dimensions/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const cleaned = rawLine.replace(/±\s*\d+\.\d+/g, '').replace(/\(\d+\.\d+%\)/g, '');
      const m = cleaned.match(/^\s*([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: Number(m[6]),
        metrics: {
          personaConsistency: Number(m[2]),
          emotionalConsistency: Number(m[3]),
          memoryIntegrity: Number(m[4]),
          relationalContinuity: Number(m[5]),
        },
      });
    }
    return rows;
  },
};

export default board;
