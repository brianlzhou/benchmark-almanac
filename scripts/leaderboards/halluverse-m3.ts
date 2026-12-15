import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.06920';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Claude-3\.5$/i.test(s)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
  if (/^Gemini-2\.5$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^PaLM 2$/i.test(s)) return 'PaLM 2 (size unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'halluverse-m3',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2602.06920)',
  headline: 'Mean hallucination-detection accuracy (%) across QA and summarization in four languages (Table 2)',
  parts: {
    qaAvg: { name: 'QA Average', group: 'Task Summary', unit: '%', better: 'higher' },
    summAvg: { name: 'Summarization Average', group: 'Task Summary', unit: '%', better: 'higher' },
    qaEn: { name: 'QA English', group: 'Question Answering', unit: '%', better: 'higher' },
    qaAr: { name: 'QA Arabic', group: 'Question Answering', unit: '%', better: 'higher' },
    qaHindi: { name: 'QA Hindi', group: 'Question Answering', unit: '%', better: 'higher' },
    qaTr: { name: 'QA Turkish', group: 'Question Answering', unit: '%', better: 'higher' },
    summEn: { name: 'Summarization English', group: 'Summarization', unit: '%', better: 'higher' },
    summAr: { name: 'Summarization Arabic', group: 'Summarization', unit: '%', better: 'higher' },
    summHindi: { name: 'Summarization Hindi', group: 'Summarization', unit: '%', better: 'higher' },
    summTr: { name: 'Summarization Turkish', group: 'Summarization', unit: '%', better: 'higher' },
  },
  aliases: {
    'Phi-4 (14B)': 'phi-4',
    'Qwen-2.5-7B': 'qwen2-5-7b',
    'Gemma-2 (27B)': 'gemma-2-27b',
    'Qwen-2.5-32B': 'qwen2-5-32b',
    'Qwen-2.5-72B': 'qwen2-5-72b',
    'LLaMA-3.3 (70B)': 'llama-3-3-70b',
    'GPT-4.1': 'gpt-4-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2\b/i.test(t.caption) && /Hallucination-detection accuracy/i.test(t.caption));
    if (!tbl) throw new Error('Halluverse-M3 Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw)) continue;
      const vals = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => firstNum(r[i]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];

      const qaAvg = round((nums[0] + nums[1] + nums[2] + nums[3]) / 4, 2);
      const summAvg = round((nums[4] + nums[5] + nums[6] + nums[7]) / 4, 2);
      const score = round(nums.reduce((a, b) => a + b, 0) / 8, 2);

      rows.push({
        model: normalizeModel(raw),
        score,
        metrics: {
          qaAvg,
          summAvg,
          qaEn: nums[0],
          qaAr: nums[1],
          qaHindi: nums[2],
          qaTr: nums[3],
          summEn: nums[4],
          summAr: nums[5],
          summHindi: nums[6],
          summTr: nums[7],
        },
      });
    }
    return rows;
  },
};

export default board;
