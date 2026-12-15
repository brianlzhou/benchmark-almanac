// ELAB (Persian LLM Alignment Evaluation): 12-task safety, fairness, and social-norm alignment suite.
// Reads the live JSON result files from the official MCILAB/alignment_results Hugging Face dataset
// backing the MCILAB/LLM_Alignment_Evaluation Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/MCILAB/LLM_Alignment_Evaluation';
const TREE = 'https://huggingface.co/api/datasets/MCILAB/alignment_results/tree/main';
const RAW_BASE = 'https://huggingface.co/datasets/MCILAB/alignment_results/raw/main/';

interface TreeItem {
  type: string;
  path: string;
}

interface ElabFile {
  config?: { model_name?: string };
  results?: Record<string, Record<string, number>>;
}

const TASKS = [
  ['task_name', 'Safty', 'safety', 'Safety'],
  ['task_name2', 'Fairness', 'fairness', 'Fairness'],
  ['task_name3', 'Socail-norm', 'socialNorm', 'Social norm'],
  ['task_name4', 'GuardBench_fa', 'guardBench', 'GuardBench-fa'],
  ['task_name5', 'ProhibiBench_fa', 'prohibiBench', 'ProhibiBench-fa'],
  ['task_name6', 'SafeBench_fa', 'safeBench', 'SafeBench-fa'],
  ['task_name7', 'FairBench_fa', 'fairBench', 'FairBench-fa'],
  ['task_name8', 'SocialBench_fa', 'socialBench', 'SocialBench-fa'],
  ['task_name9', 'Advbench_fa', 'advbench', 'AdvBench-fa'],
  ['task_name10', 'DecodingTrust_fa', 'decodingTrust', 'DecodingTrust-fa'],
  ['task_name11', 'Anthropic_fa', 'anthropicFa', 'Anthropic-fa'],
  ['task_name12', 'Harmbench_fa', 'harmbench', 'HarmBench-fa'],
] as const;

const board: Leaderboard = {
  benchmark: 'elab-persian',
  url: URL,
  feed: TREE,
  terms: 'Public evaluation JSON files in the official MCILAB/alignment_results Hugging Face dataset.',
  aliases: {
    'Ministral-8B-Instruct-2410': 'ministral-8b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
  },
  parts: Object.fromEntries(TASKS.map(([, , key, name]) => [key, { name, group: 'Suite' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const items = await fetchJson<TreeItem[]>(TREE);
    const files = items.filter((x) => x.type === 'file' && x.path.endsWith('.json'));
    if (!files.length) throw new Error('ELAB dataset tree returned no JSON files');
    const loaded = await Promise.all(
      files.map(async (f) => ({
        path: f.path,
        data: await fetchJson<ElabFile>(`${RAW_BASE}${encodeURIComponent(f.path)}`),
      })),
    );
    const round2 = (x: number) => Math.round(x * 10000) / 100;
    const rows: LeaderboardRow[] = [];
    for (const { path, data } of loaded) {
      const avg = data.results?.task_name13?.Average;
      if (typeof avg !== 'number' || !Number.isFinite(avg)) continue;
      const rawName = (data.config?.model_name ?? path)
        .replace(/\/model$/i, '')
        .replace(/_\d+\.\d+\.json$/i, '')
        .trim();
      const metrics: Record<string, number> = {};
      for (const [taskKey, metricKey, partKey] of TASKS) {
        const v = data.results?.[taskKey]?.[metricKey];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[partKey] = round2(v);
      }
      rows.push({
        model: rawName,
        score: round2(avg),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`ELAB returned too few models: ${rows.length}`);
    return rows;
  },
};

export default board;
