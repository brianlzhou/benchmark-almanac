import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-emnlp.271/';
const PDF_URL = 'https://aclanthology.org/2026.findings-emnlp.271.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.4': 'GPT-5.4',
  'Claude-Opus-4.7': 'Claude Opus 4.7',
  'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
  'Kimi-K2.6': 'Kimi K2.6',
  'GPT-5-Mini': 'GPT-5 mini',
  'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
  'Qwen2.5-VL-32B': 'Qwen2.5-VL-32B',
  'Qwen2.5-VL-72B-AWQ': 'Qwen2.5-VL-72B-AWQ',
  'InternVL3.5-14B': 'InternVL3.5-14B',
  'Gemma-3-27B': 'Gemma 3 27B',
  'InternVL3.5-8B': 'InternVL3.5-8B',
  'Qwen3.5-27B': 'Qwen3.5-27B',
  'Kimi-VL-A3B': 'Kimi-VL-A3B',
  'Phi-4-Multimodal': 'Phi-4-Multimodal',
  'Gemma-4-E4B': 'Gemma 4 E4B',
  'A3-Qwen3.5-9B': 'A3-Qwen3.5-9B',
  'Qwen3.5-9B': 'Qwen3.5-9B',
  'OpenCUA-7B': 'OpenCUA-7B',
  'OpenCUA-32B': 'OpenCUA-32B',
  'Fara-7B': 'Fara-7B',
  'UI-TARS-7B-DPO': 'UI-TARS-7B',
  'GLM-4.1V-9B': 'GLM-4.1V-9B-Thinking',
  'Idefics3-8B': 'Idefics3-8B',
};

const board: Leaderboard = {
  benchmark: 'medcua-bench',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2 and A.1 from Findings of EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
    intent: { name: 'Intent goal', group: 'Goal granularity' },
    step: { name: 'Step goal', group: 'Goal granularity' },
  },
  stats: {
    reward: { name: 'Safety-aware reward', unit: 'score', better: 'higher', note: 'Mean cumulative safety-aware task reward (Table 2).' },
    tokensPerTaskK: { name: 'Tokens per task', unit: 'thousands', better: 'lower', note: 'Average tokens consumed per task episode in thousands (Table A.1).' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower', note: 'Average agent steps per episode under a 30-step budget (Table A.1).' },
    truncation: { name: 'Truncation rate', unit: '%', better: 'lower', note: 'Percentage of episodes terminated without strict success (Table A.1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Task Outcome\s+Execution Behavior/i, /Table\s+2:\s+MedCUA results/i, 5000);
    const ta1Sec = sliceBetween(text, /Model\s+Cat\.\s+Overall\s+Easy\s+Medium\s+Hard/i, /Table\s+A\.1:\s+Expanded per-model/i, 6000);

    const rewardMap = new Map<string, number>();
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+)\s*\([^)]+\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (m) rewardMap.set(m[1], Number(m[3]));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of ta1Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9._-]+)\s+([CO])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|NA)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1];
      const model = MODEL_MAP[rawName] ?? rawName;
      const metrics: Record<string, number> = {
        easy: Number(m[4]),
        medium: Number(m[5]),
        hard: Number(m[6]),
        intent: Number(m[7]),
        step: Number(m[8]),
        tokensPerTaskK: Number(m[9]),
        truncation: Number(m[11]),
      };
      if (m[10] !== 'NA') metrics.steps = Number(m[10]);
      const reward = rewardMap.get(rawName);
      if (reward !== undefined) metrics.reward = reward;
      rows.push({
        model,
        open: m[2] === 'O',
        score: Number(m[3]),
        metrics,
      });
    }

    if (rows.length !== 23) {
      throw new Error(`medcua-bench: expected 23 rows in Table A.1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
