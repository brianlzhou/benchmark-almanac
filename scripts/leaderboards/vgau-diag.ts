import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-VL-7B-Instruct': 'Qwen2.5-VL-7B',
  'Nemotron-nano-12b-v2-vl': 'Nemotron Nano 12B v2 VL',
  'Qwen3-VL-8B-Instruct': 'Qwen3-VL-8B-Instruct',
  'Qwen3.5-9B': 'Qwen3.5-9B',
  'Qwen3.6-Plus': 'Qwen 3.6 Plus',
  'Doubao-Seed-2.0-pro': 'Doubao-Seed-2.0 Pro',
  'Gemini-3.1-Pro-Preview': 'Gemini 3.1 Pro',
  'GPT-5.4': 'GPT-5.4',
  'Janus-Pro': 'Janus-Pro (size unspecified)',
  'Nano-Banana': 'Gemini 2.5 Flash Image Preview (nano-banana)',
  'Nano Banana 2': 'Gemini 3.1 Flash Image',
};

const board: Leaderboard = {
  benchmark: 'vgau-diag',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.383/',
  feed: 'https://aclanthology.org/2026.emnlp-main.383.pdf',
  terms: 'Table 1 from the VGAU-Diag paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean solver-verified accuracy under non-oracle Text-CoT across six spatial-planning games (Maze, Sokoban, Path, Onet, Parking, Klotski) and three difficulty levels on VGAU-Diag.',
  parts: {
    maze: { name: 'Maze', group: 'Task' },
    sokoban: { name: 'Sokoban', group: 'Task' },
    path: { name: 'Path', group: 'Task' },
    onet: { name: 'Onet', group: 'Task' },
    parking: { name: 'Parking', group: 'Task' },
    klotski: { name: 'Klotski', group: 'Task' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  stats: {
    direct: { name: 'Direct Prompting Accuracy', unit: '%', better: 'higher' },
    oracleVcot: { name: 'Oracle-VCoT Control', unit: '%', better: 'higher' },
    oracleGta: { name: 'Oracle-GtA Control', unit: '%', better: 'higher' },
    oracleAugVcot: { name: 'Oracle-Aug-VCoT Control', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Method\s+Maze\s+Sokoban/, /Table\s+1:\s*Accuracy \(%\)/, 18000);

    interface Block {
      label: string;
      reasoning: boolean;
      methods: Record<string, number[]>;
    }
    const blocks: Block[] = [];
    let current: Block | null = null;

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.*?)\b(Direct|Text-CoT|Oracle-VCoT|Oracle-GtA|Oracle-Aug-VCoT)\s+((?:\d+\.\d+\s*){18})\s*$/,
      );
      if (!m) continue;
      const prefix = cleanCell(m[1]);
      const method = m[2];
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 18) continue;

      const startsNew =
        !current ||
        method === 'Direct' ||
        (method === 'Text-CoT' && ('Text-CoT' in current.methods || 'Oracle-Aug-VCoT' in current.methods));
      if (startsNew) {
        current = { label: '', reasoning: false, methods: {} };
        blocks.push(current);
      }

      if (prefix) {
        if (/^\(reasoning mode\)$/i.test(prefix)) {
          current!.reasoning = true;
        } else {
          current!.label = prefix;
        }
      }
      current!.methods[method] = nums;
    }

    const avg = (arr: number[]) => round(arr.reduce((s, v) => s + v, 0) / arr.length, 2);
    const rows: LeaderboardRow[] = [];

    for (const b of blocks) {
      const cot = b.methods['Text-CoT'];
      if (!b.label || !cot) continue;
      const metrics: Record<string, number> = {
        maze: avg(cot.slice(0, 3)),
        sokoban: avg(cot.slice(3, 6)),
        path: avg(cot.slice(6, 9)),
        onet: avg(cot.slice(9, 12)),
        parking: avg(cot.slice(12, 15)),
        klotski: avg(cot.slice(15, 18)),
        easy: avg([cot[0], cot[3], cot[6], cot[9], cot[12], cot[15]]),
        medium: avg([cot[1], cot[4], cot[7], cot[10], cot[13], cot[16]]),
        hard: avg([cot[2], cot[5], cot[8], cot[11], cot[14], cot[17]]),
      };
      if (b.methods['Direct']) metrics.direct = avg(b.methods['Direct']);
      if (b.methods['Oracle-VCoT']) metrics.oracleVcot = avg(b.methods['Oracle-VCoT']);
      if (b.methods['Oracle-GtA']) metrics.oracleGta = avg(b.methods['Oracle-GtA']);
      if (b.methods['Oracle-Aug-VCoT']) metrics.oracleAugVcot = avg(b.methods['Oracle-Aug-VCoT']);

      const row: LeaderboardRow = {
        model: MODEL_MAP[b.label] ?? guardSnapshot(b.label),
        score: avg(cot),
        metrics,
      };
      if (b.reasoning) row.setting = 'reasoning';
      rows.push(row);
    }

    if (rows.length < 18) throw new Error(`VGAU-Diag Table 1 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
