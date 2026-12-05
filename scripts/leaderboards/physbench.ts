// PhysBench (arXiv:2501.16411, ICLR 2025 Oral): physical world understanding across 10,002 interleaved
// video, image and text questions. Reads the official leaderboard JS data files published on physbench.github.io
// for both video-capable VLMs (sequential frames) and image-only VLMs (merged frames).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://physbench.github.io/#leaderboard';
const FEED_VIDEO = 'https://physbench.github.io/data/physbench_test/model_scores.js';
const FEED_NONV = 'https://physbench.github.io/data/physbench_test/model_scores_nonv.js';

interface PhysEntry {
  Model: string;
  Method?: string;
  Source?: string;
  Date?: string;
  ALL?: number;
  property?: number;
  spatial?: number;
  environment?: number;
  phenomena?: number;
}

function parseJsTable(src: string): PhysEntry[] {
  const start = src.indexOf('{');
  const end = src.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('PhysBench JS table braces not found');
  // Convert JS object literal (with trailing commas) into strict JSON
  const json = src.slice(start, end + 1).replace(/,(\s*[}\]])/g, '$1');
  const obj = JSON.parse(json) as Record<string, PhysEntry>;
  return Object.values(obj);
}

const board: Leaderboard = {
  benchmark: 'physbench',
  url: PAGE,
  feed: `${FEED_VIDEO} + ${FEED_NONV}`,
  terms: 'Official PhysBench project website publishes leaderboard JSON tables for academic and benchmarking use.',
  notModels: /^Human Performance$/i,
  aliases: {
    'O-1': 'o1',
    'GPT-4o': 'gpt-4o-may-2024',
    'Gemini-1.5-pro': 'gemini-1-5-pro-may-2024',
    'Gemini-1.5-flash': 'gemini-1-5-flash-may-2024',
    'GPT-4o-mini': 'gpt-4o-mini',
    'GPT-4V': 'gpt-4v',
    'Claude-3.5-sonnet': 'claude-3-5-sonnet',
    'Claude-3-haiku': 'claude-3-haiku',
    'LLaVA-interleave': 'llava-next-interleave-qwen-7b',
    'LLaVA-interleave-dpo': 'llava-next-interleave-qwen-7b-dpo',
    'Phi-3V': 'phi-3-vision-128k-instruct',
    'Phi-3.5V': 'phi-3-5-vision-instruct',
    'InternVL2-76B': 'internvl2-llama3-76b',
    'InternVL-Chat1.5': 'internvl-chat-v1-5',
    'LLaVA1.6-vicuna': 'llava-v1-6-vicuna-7b',
    'LLaVA1.6-mistral': 'llava-v1-6-mistral-7b',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'BLIP-2': 'blip2-flan-t5-xxl',
    'Video-LLaVA': 'video-llava-7b',
    'InstructBLIP-13B': 'instructblip-vicuna-13b',
    'MolmoE-7B': 'molmo-7b-o',
    'MolmoE-7B-D': 'molmo-7b-d',
    'MolmoE-72B': 'molmo-72b',
    'MiniCPM2': 'minicpm-v-2',
    'MiniCPM2.5': 'minicpm-llama3-v-2-5',
    'MiniCPM2.6': 'minicpm-v-2-6',
    'DeepSeek-VL-1B': 'deepseek-vl-1-3b-chat',
  },
  parts: {
    property: { name: 'Physical object properties', unit: '%', better: 'higher' },
    spatial: { name: 'Physical object relationships', unit: '%', better: 'higher' },
    environment: { name: 'Physical scene understanding', unit: '%', better: 'higher' },
    phenomena: { name: 'Physics-based dynamics', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [videoSrc, nonvSrc] = await Promise.all([fetchText(FEED_VIDEO), fetchText(FEED_NONV)]);
    const videoEntries = parseJsTable(videoSrc).map((e) => ({ entry: e, setting: 'Sequential frames' }));
    const nonvEntries = parseJsTable(nonvSrc).map((e) => ({ entry: e, setting: 'Merged frames' }));

    const rows: LeaderboardRow[] = [];
    for (const { entry, setting } of [...videoEntries, ...nonvEntries]) {
      const model = entry.Model?.replace(/[🥇🥈🥉]/g, '').trim();
      if (!model || typeof entry.ALL !== 'number' || !Number.isFinite(entry.ALL)) continue;
      const metrics: Record<string, number> = {};
      if (typeof entry.property === 'number' && Number.isFinite(entry.property)) metrics.property = entry.property;
      if (typeof entry.spatial === 'number' && Number.isFinite(entry.spatial)) metrics.spatial = entry.spatial;
      if (typeof entry.environment === 'number' && Number.isFinite(entry.environment)) metrics.environment = entry.environment;
      if (typeof entry.phenomena === 'number' && Number.isFinite(entry.phenomena)) metrics.phenomena = entry.phenomena;

      const date = entry.Date && /^\d{4}-\d{2}-\d{2}$/.test(entry.Date) ? entry.Date : undefined;
      rows.push({
        model,
        setting,
        score: entry.ALL,
        ...(date ? { date } : {}),
        metrics,
      });
    }
    if (rows.length < 70) throw new Error(`PhysBench parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
