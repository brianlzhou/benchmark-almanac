// DocFollow evaluates hierarchical constraint following in long-document rewriting across 2,436 instances.
// Table 3 reports performance across Topic Modification levels R1 to R3 (5 sub-scores SC1 to SC5 each) and overall Avg.,
// Table 4 breaks down difficulty levels L1 to L4, Table 7 lists exact model checkpoints, and Table 8 reports SC1-upweighted averages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  parsePdfRows,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.261.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw).replace(/\s*\*\s*$/, '').trim();
  const thinkMatch = s.match(/^(.+?)\s*\((thinking|no thinking)\)$/i);
  const base = thinkMatch ? thinkMatch[1].trim() : s;
  const setting = thinkMatch ? (/^thinking$/i.test(thinkMatch[2]) ? 'Thinking' : 'No thinking') : undefined;
  let model = base;
  if (/^Claude-4\.5-Sonnet$/i.test(base)) model = 'Claude Sonnet 4.5';
  else if (/^Claude-4\.5-Haiku$/i.test(base)) model = 'Claude Haiku 4.5';
  else if (/^DeepSeek-V3\.2$/i.test(base)) model = 'DeepSeek-V3.2';
  else if (/^DeepSeek-R1$/i.test(base)) model = 'DeepSeek-R1-0120';
  else if (/^Qwen3-235B$/i.test(base)) model = 'Qwen3-235B-A22B';
  else if (/^Qwen3-8B$/i.test(base)) model = 'Qwen3-8B';
  else if (/^ChatGPT-5\.2$/i.test(base)) model = 'GPT-5.2';
  else if (/^ChatGPT-5\.1$/i.test(base)) model = 'GPT-5.1';
  else if (/^ChatGPT-4o$/i.test(base)) model = 'GPT-4o (Aug 2024)';
  else if (/^LLa?Ma\s*4\s*Scout$/i.test(base)) model = 'Llama-4-Scout';
  else if (/^LLaMA-3\.1-8B$/i.test(base)) model = 'Llama-3.1-8B-Instruct';
  else model = guardSnapshot(base);
  return { model, setting };
}

const board: Leaderboard = {
  benchmark: 'docfollow',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.261/',
  feed: FEED,
  terms: 'Tables 3, 4, 7, and 8 from the DocFollow EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  aliases: {
    'DeepSeek-R1-0120': 'deepseek-r1',
  },
  parts: {
    r1: { name: 'Topic Modification R1', group: 'Topic Modification', unit: '%' },
    r2: { name: 'Topic Modification R2', group: 'Topic Modification', unit: '%' },
    r3: { name: 'Topic Modification R3', group: 'Topic Modification', unit: '%' },
    l1: { name: 'Difficulty L1', group: 'Difficulty', unit: '%' },
    l2: { name: 'Difficulty L2', group: 'Difficulty', unit: '%' },
    l3: { name: 'Difficulty L3', group: 'Difficulty', unit: '%' },
    l4: { name: 'Difficulty L4', group: 'Difficulty', unit: '%' },
  },
  stats: {
    weightedAvg: {
      name: 'SC1-weighted average',
      unit: '%',
      better: 'higher',
      note: 'Average score with double weight on topic coherence constraint SC1.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec3 = sliceBetween(text, /\f\s+R1\s+R2\s+R3/, /Table 3:\s*Performance of various LLMs/, 8000);
    const sec4 = sliceBetween(text, /\bL1\s+L2\s+L3\s+L4/, /Table 4:\s*Performance of various LLMs/, 8000);
    const sec8 = sliceBetween(text, /Rank\s+Model\s+Avg\.\s+Weighted Avg\./, /Table 8:\s*Model rankings/, 4000);

    const rows3 = parsePdfRows(sec3, { minNums: 16, maxNums: 16 });
    const rows4 = parsePdfRows(sec4, { minNums: 15, maxNums: 15 });

    const diffByKey = new Map<string, { l1: number; l2: number; l3: number; l4: number }>();
    for (const r of rows4) {
      const { model, setting } = mapModel(r.label);
      const n = r.nums;
      diffByKey.set(`${model}|${setting ?? ''}`, {
        l1: round((n[0] + n[1]) / 2, 2),
        l2: round((n[2] + n[3] + n[4]) / 3, 2),
        l3: round((n[5] + n[6] + n[7] + n[8]) / 4, 2),
        l4: round((n[9] + n[10] + n[11] + n[12] + n[13]) / 5, 2),
      });
    }

    const weightedByKey = new Map<string, number>();
    for (const line of sec8.split(/\r?\n/)) {
      const m = line.trim().match(/^\d+\s+(.+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+[+-]\d+\.\d+$/);
      if (!m) continue;
      const { model, setting } = mapModel(m[1]);
      weightedByKey.set(`${model}|${setting ?? ''}`, Number(m[3]));
    }

    const rows: LeaderboardRow[] = [];
    for (const r of rows3) {
      const { model, setting } = mapModel(r.label);
      const n = r.nums;
      const key = `${model}|${setting ?? ''}`;
      const diff = diffByKey.get(key);
      const weightedAvg = weightedByKey.get(key);
      const metrics: Record<string, number> = {
        r1: round((n[0] + n[1] + n[2] + n[3] + n[4]) / 5, 2),
        r2: round((n[5] + n[6] + n[7] + n[8] + n[9]) / 5, 2),
        r3: round((n[10] + n[11] + n[12] + n[13] + n[14]) / 5, 2),
        ...(diff ?? {}),
        ...(weightedAvg !== undefined ? { weightedAvg } : {}),
      };
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: n[15],
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`docfollow: expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
