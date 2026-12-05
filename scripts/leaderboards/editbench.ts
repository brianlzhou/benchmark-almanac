// EDIT-Bench (arXiv:2511.04486, ICLR 2026 Oral): real-world instructed code editing from Copilot Arena.
// Reads the official Complete (540 problems) and Core (108 problems) CSV feeds plus Open/Closed markers
// from waynechi.com/edit-bench/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://waynechi.com/edit-bench/';
const FEED_COMPLETE = 'https://waynechi.com/edit-bench/results-complete.csv';
const FEED_CORE = 'https://waynechi.com/edit-bench/results-core.csv';

const pct = (v: string | undefined) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10000) / 100 : undefined;
};

const board: Leaderboard = {
  benchmark: 'editbench',
  url: PAGE,
  feed: `${FEED_COMPLETE} + ${FEED_CORE}`,
  terms: 'Official EDIT-Bench website publishes full Complete (540) and Core (108) CSV result tables.',
  aliases: {
    'claude-3.5-sonnet': 'claude-3-5-sonnet-october-2024',
    'deepseek-chat-v3.1': 'deepseek-v3-1',
    'devstral-small': 'devstral-small-1-1',
    'gpt-o3-mini': 'o3-mini',
    'gpt-o4-mini': 'o4-mini',
    'llama-3.1-405b-instruct': 'llama-3-1-405b',
    'llama-3.1-8b-instruct': 'llama-3-1-8b',
    'mistral-small-3.2-24b-instruct': 'mistral-small-3-2',
    'mistralai-codestral-2508': 'codestral',
  },
  parts: {
    easy: { name: 'Easy', unit: '%', better: 'higher' },
    hard: { name: 'Hard', unit: '%', better: 'higher' },
    core: { name: 'Core (108 problems)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [completeCsv, coreCsv, html] = await Promise.all([
      fetchText(FEED_COMPLETE),
      fetchText(FEED_CORE),
      fetchText(PAGE),
    ]);

    const openMap = new Map<string, boolean>();
    for (const m of html.matchAll(/<tr><td>\d+<\/td><td>([^<]+)<\/td><td>[^<]+<\/td><td>[^<]+<\/td><td><span[^>]*>(Open|Closed)<\/span><\/td><\/tr>/gi)) {
      openMap.set(m[1].trim(), m[2].toLowerCase() === 'open');
    }

    const coreMap = new Map<string, number>();
    for (const r of parseCsv(coreCsv)) {
      const score = pct(r['Pass Rate (All)']);
      if (r.Model && score !== undefined) coreMap.set(r.Model.trim(), score);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of parseCsv(completeCsv)) {
      const rawModel = r.Model?.trim();
      const score = pct(r['Pass Rate (All)']);
      if (!rawModel || score === undefined) continue;

      let model = rawModel;
      let setting: string | undefined;
      if (rawModel.endsWith('-high')) {
        model = rawModel.slice(0, -5);
        setting = 'high';
      }

      const metrics: Record<string, number> = {};
      const easy = pct(r['Pass Rate (Easy)']);
      const hard = pct(r['Pass Rate (Hard)']);
      const core = coreMap.get(rawModel);
      if (easy !== undefined) metrics.easy = easy;
      if (hard !== undefined) metrics.hard = hard;
      if (core !== undefined) metrics.core = core;

      const open = openMap.get(rawModel);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(open !== undefined ? { open } : {}),
        metrics,
      });
    }
    if (rows.length < 40) throw new Error(`EDIT-Bench parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
