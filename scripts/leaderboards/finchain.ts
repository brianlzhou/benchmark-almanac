// FinChain (MBZUAI and collaborators): financial chain-of-thought reasoning benchmark.
// Parses the full-dataset finchainData JSON array from finchain_data.js without executing JavaScript.
import { createHash } from 'node:crypto';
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
  scores: Record<'chain_eval' | 'fac' | 'rouge_r2' | 'rouge_rl' | 'bertscore' |
    'chain_eval_std' | 'fac_std' | 'rouge_r2_std' | 'rouge_rl_std' | 'bertscore_std', number>;
}

const board: Leaderboard = {
  benchmark: 'finchain',
  static: 'paper',
  preserveSpreadLabels: true,
  headline: 'Table 2 reports ChainEval and four other measures on all 2,900 problems. Table 9 covers a separate random sample.',
  url: PAGE,
  feed: FEED,
  terms: 'Public static GitHub Pages leaderboard published by the FinChain authors at MBZUAI.',
  aliases: {
    'Qwen 2.5 7B-Instruct': 'qwen2-5-7b',
    'Llama 3.1 8B-Instruct': 'llama-3-1-8b',
  },
  stats: {
    fac: { name: 'Final answer correctness', unit: '%', better: 'higher' },
    chainEvalStd: { name: 'ChainEval standard deviation', unit: '%' },
    facStd: { name: 'Final answer correctness standard deviation', unit: '%' },
    rougeR2Std: { name: 'ROUGE R2 standard deviation', unit: '%' },
    rougeRlStd: { name: 'ROUGE RL standard deviation', unit: '%' },
    bertscoreStd: { name: 'BERTScore standard deviation', unit: '%' },
    rougeR2: { name: 'ROUGE R2', unit: '%', better: 'higher' },
    rougeRl: { name: 'ROUGE RL', unit: '%', better: 'higher' },
    bertscore: { name: 'BERTScore', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const list = jsonAfter<FinChainEntry[]>(js, 'const finchainData =');
    // Table 2 reports all 25 models and five means with standard deviations.
    // The second array uses a random subset (Table 9) and is not comparable.
    // https://aclanthology.org/2026.acl-long.662.pdf#page=6
    if (js.split('const finchainData =').length !== 2 || list.length !== 25 ||
        createHash('sha256').update(JSON.stringify(list)).digest('hex') !==
          'c1d4892657f5db9082c5830e53775b55666f671807ac9d9f05ad707b7649eba3') {
      throw new Error('FinChain: review the published Table 2 results');
    }
    const rows: LeaderboardRow[] = [];
    for (const item of list) {
      const baseName = item.model_name?.trim();
      const values = item.scores;
      if (!baseName || Object.values(values).some(v => !Number.isFinite(v) || v < 0 || v > 100)) {
        throw new Error('FinChain: invalid Table 2 entry');
      }
      const sizeStr = item.size_display && /^\d+(?:\.\d+)?B$/i.test(item.size_display.trim()) ? item.size_display.trim() : undefined;
      const rawModel =
        sizeStr && !new RegExp(`\\b${sizeStr}\\b`, 'i').test(baseName)
          ? /\bInstruct$/i.test(baseName)
            ? baseName.replace(/\bInstruct$/i, `${sizeStr}-Instruct`)
            : `${baseName}-${sizeStr}`
          : baseName;
      const metrics = {
        rougeR2: values.rouge_r2, rougeRl: values.rouge_rl, bertscore: values.bertscore,
        fac: values.fac, chainEvalStd: values.chain_eval_std, facStd: values.fac_std,
        rougeR2Std: values.rouge_r2_std, rougeRlStd: values.rouge_rl_std, bertscoreStd: values.bertscore_std,
      };
      const link = item.source_link && /^https?:\/\//.test(item.source_link) ? item.source_link : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score: values.chain_eval,
        ...(typeof item.size_b === 'number' && item.size_b > 0 ? { params: item.size_b } : {}),
        ...(link ? { link } : {}),
        metrics,
      });
    }
    if (rows.length !== 25) throw new Error(`FinChain has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
