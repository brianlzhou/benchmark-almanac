// The source reports no overall score. The headline is the plain mean of the 5 parts, computed by
// this importer. EDRAC evaluates dialectal Arabic reading comprehension on 4,977 question-answer
// pairs across five dialects: Egyptian (EGY), Moroccan (MOR), Saudi (KSA), Syrian (SYR), and
// Emirati (UAE). This importer reads the official Main leaderboard (paper Table 6) from the
// mbzuai-nlp/EDRAC repository README, averaging ROUGE-L (the first metric reported per dialect)
// across all five dialects as the headline, keeping each dialect's ROUGE-L in parts, and storing
// five-dialect mean BERTScore-F1 (mDeBERTa) and CAMeLBERTScore-F1 as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/mbzuai-nlp/EDRAC/main/README.md';

const modelInfo: Record<string, { model: string; params?: number }> = {
  'GPT-5.4': { model: 'GPT-5.4' },
  'Qwen3.6-Plus': { model: 'qwen/qwen3.6-plus' },
  'Qwen2.5-7B': { model: 'Qwen2.5-7B-Instruct', params: 7 },
  'Gemma4-31B': { model: 'google/gemma-4-31b-it', params: 31 },
  'Jais-13B-Chat': { model: 'inceptionai/jais-13b-chat', params: 13 },
  'SILMA-9B': { model: 'silma-ai/SILMA-9B-Instruct-v1.0', params: 9 },
  'Command-R7B': { model: 'CohereLabs/c4ai-command-r7b-arabic-02-2025', params: 7 },
  'Nile-Chat-4B': { model: 'MBZUAI-Paris/Nile-Chat-4B', params: 4 },
  'Atlas-Chat-2B': { model: 'MBZUAI-Paris/Atlas-Chat-2B', params: 2 },
  'Atlas-Chat-9B': { model: 'MBZUAI-Paris/Atlas-Chat-9B', params: 9 },
  'Hala-9B': { model: 'hammh0a/Hala-9B', params: 9 },
};

const dialects = [
  ['egy', 'Egyptian (EGY)'],
  ['mor', 'Moroccan (MOR)'],
  ['ksa', 'Saudi (KSA)'],
  ['syr', 'Syrian (SYR)'],
  ['uae', 'Emirati (UAE)'],
] as const;

const board: Leaderboard = {
  benchmark: 'edrac',
  static: 'paper',
  url: 'https://github.com/mbzuai-nlp/EDRAC#main-leaderboard-table-6',
  feed,
  terms: 'Public author-published results in https://github.com/mbzuai-nlp/EDRAC matching EMNLP 2026 Findings Table 6 under CC BY 4.0 (https://aclanthology.org/2026.findings-emnlp.1159/).',
  headline: 'The paper reports no overall score, so this is the plain mean of ROUGE-L (the first metric reported per dialect) across the five Arabic dialects.',
  aliases: {
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  },
  parts: Object.fromEntries(dialects.map(([k, name]) => [k, { name, group: 'Dialect', unit: 'score' }])),
  stats: {
    bertscoreMdeberta: { name: 'BERTScore-F1 (mDeBERTa, 5-dialect mean)', unit: 'score', better: 'higher' },
    camelbertscore: { name: 'CAMeLBERTScore-F1 (5-dialect mean)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.length >= 16 && t[0][1].includes('EGY RL'));
    if (!table) throw new Error('EDRAC Main leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const shortName = cells[0]?.trim();
      const info = modelInfo[shortName];
      if (!info) continue;
      const nums = cells.slice(1, 16).map(Number);
      if (nums.length !== 15 || nums.some((n) => !Number.isFinite(n))) {
        throw new Error(`EDRAC invalid numbers for ${shortName}`);
      }
      const rls = dialects.map((_, i) => nums[i * 3]);
      const bfds = dialects.map((_, i) => nums[i * 3 + 1]);
      const bfcs = dialects.map((_, i) => nums[i * 3 + 2]);
      const avg = (xs: number[]) => Number((xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2));
      const metrics: Record<string, number> = {
        bertscoreMdeberta: avg(bfds),
        camelbertscore: avg(bfcs),
      };
      dialects.forEach(([k], i) => { metrics[k] = rls[i]; });
      rows.push({
        model: info.model,
        ...(info.params ? { params: info.params } : {}),
        score: avg(rls),
        metrics,
      });
    }
    return checked(rows, 11);
  },
};

export default board;
