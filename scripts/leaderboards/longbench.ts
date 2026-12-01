// LongBench (Bai et al., ACL 2024): Tables 2 and 3 report the overall macro-average across all 21
// tasks ("Overall -> All", %), English (EN), Chinese (ZH), and all six task-category averages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://aclanthology.org/2024.acl-long.172.pdf';

const board: Leaderboard = {
  benchmark: 'longbench',
  static: 'paper',
  url: URL,
  feed: `${URL} (Tables 2 and 3, Overall All macro-average)`,
  terms: 'ACL Anthology hosts the open-access LongBench paper (CC BY 4.0). The almanac credits and links the authors.',
  headline: 'Overall macro-average score (%) across all 21 English, Chinese, and code tasks from Table 3 of the LongBench paper.',
  aliases: {
    'Llama2-7B-chat-4k': 'llama-2-7b',
    'ChatGLM2-6B': 'chatglm2-6b',
  },
  parts: {
    en: { name: 'English overall', group: 'Language' },
    zh: { name: 'Chinese overall', group: 'Language' },
    singleDocQa: { name: 'Single-Doc QA', group: 'Category' },
    multiDocQa: { name: 'Multi-Doc QA', group: 'Category' },
    summarization: { name: 'Summarization', group: 'Category' },
    fewShot: { name: 'Few-shot Learning', group: 'Category' },
    synthetic: { name: 'Synthetic', group: 'Category' },
    code: { name: 'Code', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const t2Start = raw.indexOf('Single-Doc QA');
    const t2End = raw.indexOf('Table 2: Results (%)', t2Start);
    const t3Start = raw.indexOf('Few-shot Learning', t2End);
    const t3End = raw.indexOf('Table 3: Results (%)', t3Start);
    if (t2Start < 0 || t2End < 0 || t3Start < 0 || t3End < 0) {
      throw new Error('LongBench PDF Tables 2-3 missing');
    }

    const t2Map = new Map<string, { singleDocQa: number; multiDocQa: number; summarization: number }>();
    for (const line of raw.slice(t2Start, t2End).split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){14}\d+\.\d+)\s*$/);
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 15) continue;
      t2Map.set(m[1], { singleDocQa: nums[4], multiDocQa: nums[9], summarization: nums[14] });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of raw.slice(t3Start, t3End).split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){14}\d+\.\d+)\s*$/);
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 15) continue;
      const rawModel = m[1];
      const model = /^GPT-3\.5-Turbo-16k$/i.test(rawModel) ? `${rawModel} (snapshot unspecified)` : rawModel;
      const t2 = t2Map.get(rawModel);
      const metrics: Record<string, number> = {
        ...(t2 ?? {}),
        fewShot: nums[4],
        synthetic: nums[8],
        code: nums[11],
        en: nums[12],
        zh: nums[13],
      };
      rows.push({
        model,
        score: nums[14],
        setting: 'zero-shot',
        metrics,
      });
    }
    if (rows.length !== 8) throw new Error(`Expected 8 LongBench Table 3 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
