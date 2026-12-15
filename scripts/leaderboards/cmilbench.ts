import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact checkpoints from Appendix Table 10 of the paper
const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Flash-Preview': 'Gemini 3 Flash',
  'Claude-Sonnet-4.5': 'Claude Sonnet 4.5',
  'GPT-5.1-Chat': 'GPT-5.1 Chat',
  'Qwen3-30B-A3B-Instruct': 'Qwen3-30B-A3B-Instruct (Jul 2025)',
  'LLaMA-3.1-70B-Instruct': 'Llama-3.1-70B-Instruct',
  'LLaMA-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'Qwen2.5-32B-Instruct': 'Qwen2.5-32B',
  'Qwen2.5-7B-Instruct': 'Qwen2.5-7B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'cmilbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1684/',
  feed: 'https://aclanthology.org/2026.acl-long.1684.pdf',
  terms: 'Table 5 from the CMiLBench paper in ACL 2026 (CC BY 4.0).',
  headline: 'Mean score across Tibetan, Mongolian, and Uyghur over Foundation, Chinese Minority Knowledge, and Safety Alignment task categories on CMiLBench.',
  parts: {
    tibetan: { name: 'Tibetan', group: 'Language' },
    mongolian: { name: 'Mongolian', group: 'Language' },
    uyghur: { name: 'Uyghur', group: 'Language' },
    ft: { name: 'Foundation Tasks', group: 'Category' },
    kt: { name: 'Chinese Minority Knowledge', group: 'Category' },
    st: { name: 'Safety Alignment', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Tibetan\s+Mongolian\s+Uyghur/, /Table\s+5:\s*Model Performance/, 4000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    const rows: LeaderboardRow[] = [];

    for (const r of parsed) {
      const [tFt, tKt, tSt, mFt, mKt, mSt, uFt, uKt, uSt] = r.nums;
      const rawName = cleanCell(r.label);
      const tibetan = round((tFt + tKt + tSt) / 3, 2);
      const mongolian = round((mFt + mKt + mSt) / 3, 2);
      const uyghur = round((uFt + uKt + uSt) / 3, 2);
      const ft = round((tFt + mFt + uFt) / 3, 2);
      const kt = round((tKt + mKt + uKt) / 3, 2);
      const st = round((tSt + mSt + uSt) / 3, 2);
      const score = round((tFt + tKt + tSt + mFt + mKt + mSt + uFt + uKt + uSt) / 9, 2);
      rows.push({
        model: MODEL_MAP[rawName] ?? guardSnapshot(rawName),
        score,
        metrics: { tibetan, mongolian, uyghur, ft, kt, st },
      });
    }

    if (rows.length < 14) throw new Error(`CMiLBench Table 5 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
