// Code Lingua (CodeTLingua): cross-language code translation benchmark evaluated by execution Pass@1*.
// Reads results.csv on codetlingua.github.io and computes each model's mean Pass@1* (%) across all 20 directed
// language pairs on All Datasets, keeping CodeNet and Avatar dataset averages as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardSnapshot, mean, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://codetlingua.github.io/leaderboard.html';
const FEED = 'https://codetlingua.github.io/results.csv';

const board: Leaderboard = {
  benchmark: 'code-lingua',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub Pages CSV leaderboard published by the Code Lingua authors. Robots.txt returns 404 and the site states no separate reuse restriction.',
  headline: 'Code Lingua reports per-language-pair translation pass rates, so the headline is the plain mean of Pass@1* (%) across all 20 directed language pairs on All Datasets.',
  verified: 'verified by the Code Lingua team',
  aliases: {
    'GPT-4-0125-Preview': 'gpt-4-turbo-jan-2024',
    'GPT-4-0613': 'gpt-4-jun-2023',
    'Mixtral-8x7b-INS-13B': 'mixtral-8x7b-instruct-v0-1',
    'Phi-2-2.7B': 'phi-2',
    'CodeLlama-34B': 'codellama-34b-instruct',
    'DeepSeekCoder-1.3B-INS': 'deepseek-coder-1-3b',
    'DeepSeekCoder-6.7B-INS': 'deepseek-coder-6-7b',
    'DeepSeekCoder-33B-INS': 'deepseek-coder-33b',
  },
  parts: {
    codenet: { name: 'CodeNet (20 pairs)', group: 'Dataset', unit: '%', better: 'higher' },
    avatar: { name: 'Avatar (8 pairs)', group: 'Dataset', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const records = parseCsv(csv);
    const byModel = new Map<string, { all: number[]; codenet: number[]; avatar: number[]; verified?: boolean; link?: string }>();
    for (const r of records) {
      const model = r.Model?.trim();
      const ds = r.Dataset?.trim();
      const val = Number(r['Pass@1* (%)']);
      if (!model || !ds || !Number.isFinite(val)) continue;
      const entry = byModel.get(model) ?? { all: [], codenet: [], avatar: [] };
      if (ds === 'All Datasets') entry.all.push(val);
      else if (ds === 'CodeNet') entry.codenet.push(val);
      else if (ds === 'Avatar') entry.avatar.push(val);
      if (r.Verified?.trim().toUpperCase() === 'Y') entry.verified = true;
      if (!entry.link && r.Paper && /^https?:\/\//.test(r.Paper.trim())) entry.link = r.Paper.trim();
      byModel.set(model, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, v] of byModel.entries()) {
      // Require full 20-pair coverage on All Datasets so partial models never distort the average.
      if (v.all.length < 20) continue;
      const score = mean(v.all);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const cn = mean(v.codenet);
      const av = mean(v.avatar);
      if (cn !== undefined && v.codenet.length === 20) metrics.codenet = round(cn, 2);
      if (av !== undefined && v.avatar.length === 8) metrics.avatar = round(av, 2);
      rows.push({
        model: guardSnapshot(rawModel),
        score: round(score, 2),
        verified: v.verified,
        link: v.link,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`Code Lingua expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
