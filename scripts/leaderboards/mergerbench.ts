// MergerBench (AreevAI): forecasting bidder entry and retention from M&A SEC filings up to decision cuts.
// Reads results/summary.json directly from the Hugging Face dataset repository.
// Headline is test AUROC on the primary `bid` task (1,595 events) with 95% CI; `stay`, `new_bidder`, and `sponsor_buyer` AUROCs are in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/areevai/mergerbench';
const FEED = `${PAGE}/raw/main/results/summary.json`;

interface SysEntry {
  kind?: string;
  auroc?: [number, number, number];
}
interface TaskSummary {
  systems: Record<string, SysEntry>;
}
type Summary = Record<'bid' | 'stay' | 'new_bidder' | 'sponsor_buyer', TaskSummary>;

// Map internal summary.json keys to the exact model names and settings printed in the dataset card.
const SYSTEM_MAP: Record<string, { model: string; setting?: string }> = {
  'Claude: opus-shots8': { model: 'Claude Opus 5.5', setting: '8-shot' },
  'Claude: opus': { model: 'Claude Opus 5.5', setting: 'zero-shot' },
  'Claude: sonnet': { model: 'Claude Sonnet 5.5', setting: 'zero-shot' },
  'Claude: haiku': { model: 'Claude Haiku 5.5', setting: 'zero-shot' },
  'Open weights: deepseek-v4-pro-noreason': { model: 'DeepSeek V4 Pro', setting: 'zero-shot, reasoning off' },
  'Open weights: gemma-4-31b': { model: 'Gemma 4 31B', setting: 'zero-shot' },
  'Open weights: glm-5.3': { model: 'GLM-5.3', setting: 'zero-shot' },
  'Open weights: gpt-oss-120b': { model: 'gpt-oss-120b', setting: 'zero-shot' },
  'Open weights: qwen3.8-27b': { model: 'Qwen3.8-27B', setting: 'zero-shot' },
  'Qwen3.5-2B_L4096': { model: 'Qwen3.5-2B', setting: 'fine-tuned (LoRA, 2 seeds)' },
  'Qwen3.5-0.8B_L4096': { model: 'Qwen3.5-0.8B', setting: 'fine-tuned (LoRA, 3 seeds)' },
  'ModernBERT-large_L4096': { model: 'ModernBERT-large', setting: 'fine-tuned' },
  'ModernBERT-base_L4096_lr5e-5_e4': { model: 'ModernBERT-base', setting: 'fine-tuned (4 epochs, lr 5e-5)' },
  'ModernBERT-base_L4096': { model: 'ModernBERT-base', setting: 'fine-tuned (first setting)' },
};

const board: Leaderboard = {
  benchmark: 'mergerbench',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by AreevAI on Hugging Face; source attribution and dataset terms apply.',
  headline: 'Test AUROC on the primary bid task (1,595 events), with stay, new_bidder, and sponsor_buyer AUROCs stored in parts.',
  parts: {
    stay: { name: 'Stay (816 events)', group: 'Task', unit: 'score' },
    newBidder: { name: 'New bidder (550 events)', group: 'Task', unit: 'score' },
    sponsorBuyer: { name: 'Sponsor buyer (534 events)', group: 'Task', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Summary>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const [k, bid] of Object.entries(data.bid?.systems ?? {})) {
      if (bid.kind === 'free baseline' || bid.kind === 'stacked' || !bid.auroc) continue;
      const mapped = SYSTEM_MAP[k] ?? { model: k.replace(/^(?:Claude|Open weights):\s*/i, '') };
      const [score, low, high] = bid.auroc;
      const metrics: Record<string, number> = {};
      const stay = data.stay?.systems?.[k]?.auroc?.[0];
      const nb = data.new_bidder?.systems?.[k]?.auroc?.[0];
      const sb = data.sponsor_buyer?.systems?.[k]?.auroc?.[0];
      if (typeof stay === 'number') metrics.stay = stay;
      if (typeof nb === 'number') metrics.newBidder = nb;
      if (typeof sb === 'number') metrics.sponsorBuyer = sb;
      rows.push({
        model: mapped.model,
        score,
        low,
        high,
        setting: mapped.setting,
        open: bid.kind?.includes('open weights') ? true : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
