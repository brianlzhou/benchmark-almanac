import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round } from '../lib/boards/np-acl5a-tables.ts';

// Full model names from Section 3 and Appendix G of the paper
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-VL2-Small': 'DeepSeek-VL2-Small',
  'DeepSeekVL2-tiny': 'DeepSeek-VL2-Tiny',
  'Gemma3-12B': 'Gemma 3 12B',
  'InternVL-2.5-8B': 'InternVL2.5-8B',
  'LLaVA-OV-8B': 'LLaVA-OneVision-1.5-8B-Instruct',
  'Llama Scout 17B': 'Llama 4 Scout',
  'Phi-4': 'Phi-4-multimodal',
  'Qwen2.5-7B': 'Qwen2.5-VL-7B',
  'gemini-2.5-flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'GPT-5-mini': 'GPT-5 mini',
  'Qwen3.5-4B': 'Qwen3.5-4B',
  'Qwen3.6-27B': 'Qwen3.6 27B',
  'Qwen3.6-35B-A3B': 'Qwen 3.6 35B-A3B',
};

const HARD_TABLES: { num: number; key: string }[] = [
  { num: 11, key: 'aircraft' },
  { num: 13, key: 'dogs' },
  { num: 15, key: 'cars' },
  { num: 17, key: 'food101' },
  { num: 19, key: 'cub' },
];

const board: Leaderboard = {
  benchmark: 'stress-fg',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2223/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.2223.pdf',
  terms: 'Tables 11, 13, 15, 17, and 19 from the STRESS-FG paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean Hard split accuracy across all six single-image diagnostic tasks and five fine-grained domains (FGVC Aircraft, Stanford Dogs, Stanford Cars, Food-101, and CUB) on STRESS-FG.',
  parts: {
    task0a: { name: 'Task 0a (Class + Desc)', group: 'Task' },
    task0b: { name: 'Task 0b (Class Only)', group: 'Task' },
    task0c: { name: 'Task 0c (Desc Only)', group: 'Task' },
    task1a: { name: 'Task 1a (Name Conflict)', group: 'Task' },
    task1b: { name: 'Task 1b (Desc Conflict)', group: 'Task' },
    task2: { name: 'Task 2 (Synthetic Label)', group: 'Task' },
    aircraft: { name: 'FGVC Aircraft', group: 'Domain' },
    dogs: { name: 'Stanford Dogs', group: 'Domain' },
    cars: { name: 'Stanford Cars', group: 'Domain' },
    food101: { name: 'Food-101', group: 'Domain' },
    cub: { name: 'CUB Birds', group: 'Domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    // Columns in each Hard table: [0c, 1a, 1b, 2, 0a, 0b]
    const byModel = new Map<string, Record<string, number[]>>();

    for (const tbl of HARD_TABLES) {
      const m = text.match(new RegExp(`Table\\s+${tbl.num}:`));
      if (!m || m.index === undefined) throw new Error(`STRESS-FG Table ${tbl.num} not found`);
      const chunk = text.slice(Math.max(0, m.index - 4000), m.index);
      const hdrIdx = chunk.lastIndexOf('0c(desc.)');
      if (hdrIdx < 0) throw new Error(`STRESS-FG Table ${tbl.num} header not found`);
      const body = chunk.slice(hdrIdx);
      let count = 0;
      for (const line of body.split(/\r?\n/)) {
        const rm = line.match(/^\s*([A-Za-z][A-Za-z0-9. -]+?)\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
        if (!rm) continue;
        const label = cleanCell(rm[1]);
        const vals = rm.slice(3).map(Number);
        const rec = byModel.get(label) ?? {};
        rec[tbl.key] = vals;
        byModel.set(label, rec);
        count++;
      }
      if (count < 13) throw new Error(`STRESS-FG Table ${tbl.num} parsed only ${count} rows`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [label, domains] of byModel) {
      const domainList = HARD_TABLES.map((t) => domains[t.key]).filter(Boolean);
      if (domainList.length !== HARD_TABLES.length) continue;
      const taskMean = (idx: number) => round(domainList.reduce((s, d) => s + d[idx], 0) / domainList.length, 2);
      const task0c = taskMean(0);
      const task1a = taskMean(1);
      const task1b = taskMean(2);
      const task2 = taskMean(3);
      const task0a = taskMean(4);
      const task0b = taskMean(5);
      const score = round((task0a + task0b + task0c + task1a + task1b + task2) / 6, 2);

      const metrics: Record<string, number> = {
        task0a,
        task0b,
        task0c,
        task1a,
        task1b,
        task2,
      };
      for (const tbl of HARD_TABLES) {
        const vals = domains[tbl.key];
        metrics[tbl.key] = round(vals.reduce((s, v) => s + v, 0) / vals.length, 2);
      }

      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score,
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`STRESS-FG parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
