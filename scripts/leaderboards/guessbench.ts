import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.1264.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.15421';

export default {
  benchmark: 'guessbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from GuessBench (ACL Anthology 2026.acl-long.1264, Table 1), licensed under CC BY 4.0.',
  headline:
    'Overall composite active reasoning score S (%) across real-world, perception-oriented, and knowledge-oriented domains from Table 1 of the GuessBench paper (converted from 0 to 1 scale to percentages). Table 1 caption and Table 3 identify Qwen3-VL-Ins and Qwen3-VL-Thk as Qwen3-VL-30B-A3B Instruct and Thinking. Undated GPT-4o-mini, Kimi-VL-Thinking, and MiMo-VL snapshots are guarded.',
  parts: {
    real: { name: 'Real', unit: '%', better: 'higher' },
    perception: { name: 'Perception Average', unit: '%', better: 'higher' },
    knowledge: { name: 'Knowledge Average', unit: '%', better: 'higher' },
    city: { name: 'City', group: 'Perception', unit: '%', better: 'higher' },
    face: { name: 'Face', group: 'Perception', unit: '%', better: 'higher' },
    kitchen: { name: 'Kitchen', group: 'Perception', unit: '%', better: 'higher' },
    livingroom: { name: 'Livingroom', group: 'Perception', unit: '%', better: 'higher' },
    nature: { name: 'Nature', group: 'Perception', unit: '%', better: 'higher' },
    animal: { name: 'Animal', group: 'Knowledge', unit: '%', better: 'higher' },
    traffic: { name: 'Traffic', group: 'Knowledge', unit: '%', better: 'higher' },
    vehicle: { name: 'Vehicle', group: 'Knowledge', unit: '%', better: 'higher' },
    occupation: { name: 'Occupation', group: 'Knowledge', unit: '%', better: 'higher' },
  },
  aliases: {
    'Intern3-VL-2B': 'internvl3-2b',
    'Intern3-VL-8B': 'internvl3-8b',
    'Intern3-VL-14B': 'internvl3-14b',
    'Intern3-VL-38B': 'internvl3-38b',
    'Intern3-VL-78B': 'internvl3-78b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Intern3.5-VL-4B': 'internvl3-5-4b',
    'Intern3.5-VL-8B': 'internvl3-5-8b',
    'Intern3.5-VL-14B': 'internvl3-5-14b',
    'Intern3.5-VL-38B': 'internvl3-5-38b',
    'Kimi-VL': 'kimi-vl-a3b-instruct',
    'Qwen3-VL-Ins': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-Thk': 'qwen3-vl-30b-a3b-thinking',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Real[\s\S]{0,200}Per\.\s+Know\.\s+Total/i,
      /Table 1:\s*Model performance across different categories/i,
      5000,
    );
    const parsed = parsePdfRows(sec, { minNums: 13, maxNums: 13, skipRe: /^(?:–|-|Average|Model)$/i });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      let model = r.label;
      if (model === 'Kimi-VL-Thk.') model = 'Kimi-VL-A3B-Thinking (snapshot unspecified)';
      else if (model === 'Mimo-VL') model = 'MiMo-VL-7B-RL (snapshot unspecified)';
      else if (model === 'Intern3.5-VL-2B') model = 'InternVL3.5-2B';
      else model = guardSnapshot(model);

      const pct = (i: number) => round(r.nums[i] * 100, 2);
      return {
        model,
        score: pct(12),
        metrics: {
          real: pct(0),
          city: pct(1),
          face: pct(2),
          kitchen: pct(3),
          livingroom: pct(4),
          nature: pct(5),
          animal: pct(6),
          traffic: pct(7),
          vehicle: pct(8),
          occupation: pct(9),
          perception: pct(10),
          knowledge: pct(11),
        },
      };
    });

    if (rows.length !== 20) {
      throw new Error(`guessbench: expected 20 MLLM rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
