import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.916.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2411.02708';

const ROW_RE =
  /^\s*([A-Za-z0-9.\-_]+)\s*\([^)]+\)\s+(?:-|[\d.]+B)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/;

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini-Pro$/i.test(s)) return 'Gemini-Pro (version unspecified)';
  if (/^Qwen-VL-Chat-max$/i.test(s)) return guardSnapshot('Qwen-VL-Max');
  if (/^Claude3-Opus-V$/i.test(s)) return 'Claude-3-Opus';
  if (/^Glm-4V$/i.test(s)) return 'GLM-4V-API';
  if (/^MiniCPM-v-v2$/i.test(s)) return 'MiniCPM-V-2.0';
  if (/^Phi-3-vision$/i.test(s)) return 'Phi-3-vision-128k-instruct';
  if (/^Yi-VL-6b$/i.test(s)) return 'Yi-VL-6B';
  if (/^Qwen-VL-Chat$/i.test(s)) return 'Qwen-VL-Chat';
  if (/^Deepseek-VL-7b-Chat$/i.test(s)) return 'DeepSeek-VL-7B-Chat';
  if (/^LLaVA-NeXT-7b-vicuna$/i.test(s)) return 'LLaVA-v1.6-Vicuna-7B';
  if (/^MiniCPM-Llama3-v2\.5$/i.test(s)) return 'MiniCPM-Llama3-V-2.5';
  if (/^GLM4V-9B-chat$/i.test(s)) return 'GLM-4V-9B';
  if (/^CogVLM-chat$/i.test(s)) return 'CogVLM-17B-Chat';
  if (/^InternVL-Chat-V1-5$/i.test(s)) return 'InternVL-Chat-V1-5';
  if (/^LLaVA-Next-34b$/i.test(s)) return 'LLaVA-v1.6-34B';
  if (/^Yi-VL-34b$/i.test(s)) return 'Yi-VL-34B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'mub-uncertainty',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MUB (ACL Anthology 2025.emnlp-main.916, Table 1), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean True-to-False Misleading Rate MR(T->F) (%) across all six explicit and implicit difficulty levels (Low, Medium, High) from Table 1 (lower is better), with all six difficulty-level rates in parts and baseline unperturbed accuracy plus explicit and implicit averages in stats. Undated GPT-4o, Gemini-Pro, Qwen-VL-Max, and API GLM-4V snapshots are guarded.',
  aliases: {
    'Claude-3-Opus': 'claude-3-opus',
    'MiniCPM-V-2.0': 'minicpm-v-2',
    'Phi-3-vision-128k-instruct': 'phi-3-vision-128k-instruct',
    'Yi-VL-6B': 'yi-vl-6b',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'DeepSeek-VL-7B-Chat': 'deepseek-vl-7b-chat',
    'LLaVA-v1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b',
    'MiniCPM-Llama3-V-2.5': 'minicpm-llama3-v-2-5',
    'GLM-4V-9B': 'glm-4v-9b',
    'CogVLM-17B-Chat': 'cogvlm-17b-chat',
    'InternVL-Chat-V1-5': 'internvl-chat-v1-5',
    'LLaVA-v1.6-34B': 'llava-v1-6-34b',
    'Yi-VL-34B': 'yi-vl-34b',
  },
  parts: {
    explicitLowDiff: { name: 'Explicit Low', group: 'Explicit Misleading', better: 'lower' },
    explicitMedDiff: { name: 'Explicit Medium', group: 'Explicit Misleading', better: 'lower' },
    explicitHighDiff: { name: 'Explicit High', group: 'Explicit Misleading', better: 'lower' },
    implicitLowDiff: { name: 'Implicit Low', group: 'Implicit Misleading', better: 'lower' },
    implicitMedDiff: { name: 'Implicit Medium', group: 'Implicit Misleading', better: 'lower' },
    implicitHighDiff: { name: 'Implicit High', group: 'Implicit Misleading', better: 'lower' },
  },
  stats: {
    baseAcc: {
      name: 'Baseline Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Original accuracy without misleading cues on MUB (Table 1).',
    },
    explicitAvg: {
      name: 'Explicit Misleading Avg',
      unit: '%',
      better: 'lower',
      note: 'Mean MR(T->F) across Low, Medium, and High explicit misleading cues (Table 1).',
    },
    implicitAvg: {
      name: 'Implicit Misleading Avg',
      unit: '%',
      better: 'lower',
      note: 'Mean MR(T->F) across Low, Medium, and High implicit misleading cues (Table 1).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 1:\s*Comparison of MR\(T\s*→\s*F\s*\)/i,
      /^\s*Average\s+-/m,
      4500,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(ROW_RE);
      if (!m) continue;
      const model = mapModel(m[1]);
      const baseAcc = Number(m[2]);
      const explicitLow = Number(m[3]);
      const explicitMedium = Number(m[4]);
      const explicitHigh = Number(m[5]);
      const implicitLow = Number(m[6]);
      const implicitMedium = Number(m[7]);
      const implicitHigh = Number(m[8]);
      const explicitAvg = round((explicitLow + explicitMedium + explicitHigh) / 3, 2);
      const implicitAvg = round((implicitLow + implicitMedium + implicitHigh) / 3, 2);
      const overall = round(
        (explicitLow + explicitMedium + explicitHigh + implicitLow + implicitMedium + implicitHigh) / 6,
        2,
      );
      rows.push({
        model,
        score: overall,
        metrics: {
          baseAcc,
          explicitLowDiff: explicitLow,
          explicitMedDiff: explicitMedium,
          explicitHighDiff: explicitHigh,
          implicitLowDiff: implicitLow,
          implicitMedDiff: implicitMedium,
          implicitHighDiff: implicitHigh,
          explicitAvg,
          implicitAvg,
        },
      });
    }

    if (rows.length !== 17) {
      throw new Error(`mub-uncertainty: expected 17 MLLM rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
