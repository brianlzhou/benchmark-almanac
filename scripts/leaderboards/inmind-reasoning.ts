import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.254.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.16072';

export default {
  benchmark: 'inmind-reasoning',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from InMind (EMNLP 2025, Tables 2 and 3), licensed under CC BY 4.0.`,
  parts: {
    player_id_top1: { name: 'Player ID Top-1 Acc.', unit: '%', better: 'higher' },
    player_id_top3: { name: 'Player ID Top-3 Acc.', unit: '%', better: 'higher' },
    trace_attr_base: { name: 'Trace Attribution (Base)', unit: '%', better: 'higher' },
    trace_attr_prior: { name: 'Trace Attribution (+Prior Trace)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean accuracy (%) across Player Identification Top-1 (Table 2) and Trace Attribution Base (Table 3) on InMind-Avalon (EMNLP 2025), converted from decimal fractions to percentages. Table 8 specifies QwQ (32B). Undated GPT-4o and DeepSeek-R1 checkpoints are guarded.',
  aliases: {
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen2.5-14B': 'qwen2-5-14b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Yi1.5-9B': 'yi-1-5-9b-chat',
    'Yi1.5-34B': 'yi-1-5-34b',
    'GLM4-9B': 'glm-4-9b-chat',
    'InternLM2.5-20B': 'internlm2-5-20b-chat',
    QwQ: 'qwq-32b',
    'O3-mini': 'o3-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /Model\s+Top-1\s+Top-3\s+BERT/i, /Table 2:\s*Player identification accuracy/i, 3000);
    const idMap = new Map<string, [number, number]>();
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(
        /\s{2,}(Qwen2\.5-7B|Qwen2\.5-14B|Qwen2\.5-72B|Yi1\.5-9B|Yi1\.5-34B|GLM4-9B|InternLM2\.5-20B|GPT-4o|DeepSeek-R1|QwQ|O3-mini)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/,
      );
      if (m) idMap.set(m[1], [round(Number(m[2]) * 100, 1), round(Number(m[3]) * 100, 1)]);
    }
    const sec3 = sliceBetween(text, /Base\s+\+\s*Prior\s+Impact/i, /Table 3:\s*Trace attribution accuracy/i, 3000);
    const rows = [];
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Qwen2\.5-7B|Qwen2\.5-14B|Qwen2\.5-72B|Yi1\.5-9B|Yi1\.5-34B|GLM4-9B|InternLM2\.5-20B|GPT-4o|DeepSeek-R1|QwQ|O3-mini)\s+(0\.\d+)\s+(0\.\d+)\s+[-+−]\d+\.\d+/,
      );
      if (!m) continue;
      const pid = idMap.get(m[1]);
      if (!pid) continue;
      const traceBase = round(Number(m[2]) * 100, 1);
      const tracePrior = round(Number(m[3]) * 100, 1);
      rows.push({
        model: guardSnapshot(m[1]),
        score: round((pid[0] + traceBase) / 2, 2),
        metrics: {
          player_id_top1: pid[0],
          player_id_top3: pid[1],
          trace_attr_base: traceBase,
          trace_attr_prior: tracePrior,
        },
      });
    }
    if (rows.length < 11) throw new Error(`inmind-reasoning: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
