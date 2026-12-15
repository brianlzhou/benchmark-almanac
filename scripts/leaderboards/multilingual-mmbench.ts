// Multilingual MMBench evaluates multimodal LLMs on MMBench dev image questions across six languages (en, zh, pt, ar, tr, ru).
// Reads Table 1 from the Parrot arXiv HTML paper, reporting the plain unweighted mean MMBench accuracy (%) across all six languages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2406.02539';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'multilingual-mmbench',
  url: 'https://arxiv.org/abs/2406.02539',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Multilingual MMBench accuracy (%) across English, Chinese, Portuguese, Arabic, Turkish, and Russian from Table 1.',
  parts: {
    en: 'English',
    zh: 'Chinese',
    pt: 'Portuguese',
    ar: 'Arabic',
    tr: 'Turkish',
    ru: 'Russian',
  },
  aliases: {
    'LLaVA-1.5 (Vicuna-v1.5-7B)': 'llava-v1-5-7b',
    'DeepSeek-VL-7B': 'deepseek-vl-7b-chat',
    'GLM-4v-9B': 'glm-4v-9b',
    'Idefics3-8B': 'idefics3-8b-llama3',
    'Qwen2-VL (Qwen2-7B)': 'qwen2-vl-7b-instruct',
    'LLaVA-OneVision (Qwen2-7B)': 'llava-onevision-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Method' && t[0]?.includes('MMMB') && t[0]?.includes('MMBench') && t[1]?.includes('en'),
    );
    if (!table) throw new Error('Multilingual MMBench Table 1 missing');
    const langs = ['en', 'zh', 'pt', 'ar', 'tr', 'ru'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const base = (r[0] ?? '').replace(/\s*\([^)]*\d{4}[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      const llm = (r[1] ?? '').trim();
      if (!base) continue;
      const model = /Parrot|LLaVA-1\.5|Qwen2-VL|LLaVA-OneVision/i.test(base) && llm ? `${base} (${llm})` : base;
      const vals = langs.map((_, i) => num(r[i + 8]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      langs.forEach((l, i) => { metrics[l] = nums[i]; });
      rows.push({
        model,
        score: r2(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 16);
  },
};

export default board;
