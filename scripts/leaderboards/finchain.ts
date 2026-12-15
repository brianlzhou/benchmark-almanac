// FinChain (MBZUAI and collaborators): financial chain-of-thought reasoning benchmark.
// Parses the full-dataset finchainData JSON array from finchain_data.js without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://mbzuai-nlp.github.io/finchain/leaderboard.html';
const FEED = 'https://mbzuai-nlp.github.io/finchain/finchain_data.js';

interface FinChainEntry {
  model_name?: string;
  size_b?: number | null;
  size_display?: string | null;
  source_link?: string;
  scores?: {
    chain_eval?: number;
    rouge_r2?: number;
    rouge_rl?: number;
    bertscore?: number;
  };
}

const board: Leaderboard = {
  benchmark: 'finchain',
  url: PAGE,
  feed: FEED,
  terms: 'Public static GitHub Pages leaderboard published by the FinChain authors at MBZUAI.',
  aliases: {
    'Qwen 2.5 7B-Instruct': 'qwen2-5-7b',
    'Llama 3.1 8B-Instruct': 'llama-3-1-8b',
  },
  stats: {
    rougeR2: { name: 'ROUGE R2', unit: '%', better: 'higher' },
    rougeRl: { name: 'ROUGE RL', unit: '%', better: 'higher' },
    bertscore: { name: 'BERTScore', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const list = jsonAfter<FinChainEntry[]>(js, 'const finchainData =');
    if (!list.length) throw new Error('FinChain finchainData array empty');
    const rows: LeaderboardRow[] = [];
    for (const item of list) {
      const baseName = item.model_name?.trim();
      const score = item.scores?.chain_eval;
      if (!baseName || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const sizeStr = item.size_display && /^\d+(?:\.\d+)?B$/i.test(item.size_display.trim()) ? item.size_display.trim() : undefined;
      const rawModel =
        sizeStr && !new RegExp(`\\b${sizeStr}\\b`, 'i').test(baseName)
          ? /\bInstruct$/i.test(baseName)
            ? baseName.replace(/\bInstruct$/i, `${sizeStr}-Instruct`)
            : `${baseName}-${sizeStr}`
          : baseName;
      const metrics: Record<string, number> = {};
      if (typeof item.scores?.rouge_r2 === 'number' && Number.isFinite(item.scores.rouge_r2)) metrics.rougeR2 = item.scores.rouge_r2;
      if (typeof item.scores?.rouge_rl === 'number' && Number.isFinite(item.scores.rouge_rl)) metrics.rougeRl = item.scores.rouge_rl;
      if (typeof item.scores?.bertscore === 'number' && Number.isFinite(item.scores.bertscore)) metrics.bertscore = item.scores.bertscore;
      const link = item.source_link && /^https?:\/\//.test(item.source_link) ? item.source_link : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(typeof item.size_b === 'number' && item.size_b > 0 ? { params: item.size_b } : {}),
        ...(link ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`FinChain has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
