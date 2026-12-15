// Chinese SimpleVQA tests visual subject recognition and Chinese factual QA for vision-language models.
// Table 3 reports overall Merged Q&A and Recognition Q&A scores across 35 closed-source and open-source LVLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2502.11718';

const board: Leaderboard = {
  benchmark: 'chinese-simplevqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.11718',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2502.11718 with robots.txt allowing HTML access.',
  aliases: {
    'Claude 3.5 Sonnet 2024-10-22': 'claude-3-5-sonnet-october-2024',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
  },
  headline: 'The paper reports Merged Q&A and Recognition Q&A separately without a combined average, so this is the Merged Q&A F-score from Table 3, with Recognition Q&A in parts.',
  parts: {
    recognitionF1: { name: 'Recognition Q&A F-score', unit: '%', better: 'higher' },
    recognitionCo: { name: 'Recognition Q&A correct rate', unit: '%', better: 'higher' },
  },
  stats: {
    mergedCo: { name: 'Merged Q&A correct rate', unit: '%', better: 'higher' },
    mergedIn: { name: 'Merged Q&A incorrect rate', unit: '%', better: 'lower' },
    mergedNa: { name: 'Merged Q&A not attempted rate', unit: '%', better: 'lower' },
    mergedCga: { name: 'Merged Q&A correct given attempted', unit: '%', better: 'higher' },
    recognitionCga: { name: 'Recognition Q&A correct given attempted', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.some((c) => c.includes('Merged Q&A')) && g[0]?.some((c) => c.includes('Recognition Q&A')) && g[1]?.length === 11);
    if (!t) throw new Error('Chinese SimpleVQA Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      let model = (r[0] ?? '').trim();
      const score = num(r[5]);
      if (!model || score === undefined) continue;
      // Paper distinguishes the June and October 2024 Claude 3.5 Sonnet releases as sonnet and sonnet2.
      if (model === 'Claude-3.5-sonnet2') model = 'Claude 3.5 Sonnet 2024-10-22';
      else if (model === 'Claude-3.5-sonnet') model = 'Claude 3.5 Sonnet 2024-06-20';
      else if (/^Gemini-2\.0-flash$/i.test(model)) model = 'Gemini 2.0 Flash (snapshot unspecified)';
      else if (model.startsWith('InterVL')) model = model.replace(/^InterVL/, 'InternVL');
      else if (model.startsWith('LLaVA-onevison')) model = model.replace(/^LLaVA-onevison/, 'LLaVA-OneVision');

      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [
        ['mergedCo', 1], ['mergedIn', 2], ['mergedNa', 3], ['mergedCga', 4],
        ['recognitionCo', 6], ['recognitionCga', 9], ['recognitionF1', 10],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 35);
  },
};

export default board;
