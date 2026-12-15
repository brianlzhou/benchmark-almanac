// HumanEval Pro and MBPP Pro (CodeEval-Pro): self-invoking code generation benchmarks.
// Reads data.csv from answers111.github.io/evalpro.github.io/ and computes the plain mean of
// HumanEval Pro (0 shot) and MBPP Pro (0 shot) pass rates (%), preserving both as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { guardSnapshot, mean, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://answers111.github.io/evalpro.github.io/leaderboard.html';
const FEED = 'https://answers111.github.io/evalpro.github.io/data.csv';

const board: Leaderboard = {
  benchmark: 'humaneval-pro-mbpp-pro',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub Pages CSV leaderboard published by the CodeEval-Pro authors. Robots.txt returns 404 and the site states no separate reuse restriction.',
  headline: 'CodeEval-Pro lists HumanEval Pro and MBPP Pro pass rates side by side, so the headline is the plain mean of both 0-shot self-invoking benchmarks.',
  aliases: {
    'Mistral-Large-instruct-2411': 'mistral-large-2-nov-2024',
    'LLaMA3-70B-instruct': 'llama-3-70b',
    'LLaMA-3.3-70B-instruct': 'llama-3-3-70b-instruct',
    'DeepseekCoder-6.7B-instruct': 'deepseek-coder-6-7b',
    'DeepseekCoder-33B-instruct': 'deepseek-coder-33b',
  },
  parts: {
    humanevalPro: { name: 'HumanEval Pro (0-shot)', unit: '%', better: 'higher' },
    mbppPro: { name: 'MBPP Pro (0-shot)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const records = parseCsv(csv);
    const rows: LeaderboardRow[] = [];
    for (const r of records) {
      const rawModel = r.Model?.trim();
      const hePro = num(r['HumanEval Pro (0 shot)']);
      const mbppPro = num(r['MBPP Pro (0 shot)']);
      if (!rawModel || hePro === undefined || mbppPro === undefined) continue;
      const avg = mean([hePro, mbppPro]);
      if (avg === undefined) continue;
      const rawLink = r.Link?.trim().replace(/^'+|'+$/g, '');
      rows.push({
        model: guardSnapshot(rawModel),
        score: round(avg, 2),
        setting: '0-shot',
        link: rawLink && /^https?:\/\//.test(rawLink) ? rawLink : undefined,
        metrics: { humanevalPro: hePro, mbppPro },
      });
    }
    if (rows.length < 20) throw new Error(`HumanEval Pro and MBPP Pro expected >= 20 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
