import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Doubao-Seed-2.0-Pro': 'Doubao-Seed-2.0 Pro',
  'GPT-4.1-mini': 'GPT-4.1 mini',
  'GPT-4.1-nano': 'GPT-4.1 nano',
};

const board: Leaderboard = {
  benchmark: 'flexbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1521/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1521.pdf',
  terms: 'Table 3 from the FlexBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean workflow achievement across nine multi-turn instruction-conditioned suites judged by Claude Opus 4.6, scaled to percentage.',
  parts: {
    fastRun: { name: 'FastRun', group: 'Business' },
    threePl: { name: '3PL', group: 'Business' },
    course: { name: 'Course', group: 'Academic' },
    exam: { name: 'Exam', group: 'Academic' },
    it: { name: 'IT', group: 'Academic' },
    twoFa: { name: '2FA', group: 'Academic' },
    museum: { name: 'Museum', group: 'Personal' },
    travel: { name: 'Travel', group: 'Personal' },
    confReg: { name: 'ConfReg', group: 'Personal' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+FastRun\s+3PL\s+Course/, /Table\s+3:\s*Main results/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    const rows: LeaderboardRow[] = [];

    for (const r of parsed) {
      const [fastRun, threePl, course, exam, it, twoFa, museum, travel, confReg, avg] = r.nums;
      if (!Number.isFinite(avg)) continue;
      const key = cleanCell(r.label);
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: round(avg * 100, 1),
        metrics: {
          fastRun: round(fastRun * 100, 1),
          threePl: round(threePl * 100, 1),
          course: round(course * 100, 1),
          exam: round(exam * 100, 1),
          it: round(it * 100, 1),
          twoFa: round(twoFa * 100, 1),
          museum: round(museum * 100, 1),
          travel: round(travel * 100, 1),
          confReg: round(confReg * 100, 1),
        },
      });
    }

    if (rows.length < 9) throw new Error(`FlexBench Table 3 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
