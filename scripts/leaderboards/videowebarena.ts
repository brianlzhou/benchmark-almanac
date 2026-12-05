// VideoWebArena (arXiv:2410.19100, ICLR 2025): evaluating long-context multimodal web agents on
// video-tutorial tasks. Reads Table 6 (400 Factual Retention tasks across six domains) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2410.19100';

const pct = (s: string | undefined) => {
  const n = Number(s?.replace(/%/g, '').trim());
  return Number.isFinite(n) ? n : undefined;
};

const DOMAIN_KEY: Record<string, string> = {
  Classifieds: 'classifieds',
  Gitlab: 'gitlab',
  Map: 'map',
  Reddit: 'reddit',
  'Shopping (admin)': 'shoppingAdmin',
  Shopping: 'shopping',
};

const board: Leaderboard = {
  benchmark: 'videowebarena',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.19100',
  feed: `${FEED} (Table 6 Factual Retention Tasks)`,
  terms: PAPER_TERMS,
  notModels: /^Human Performance$/i,
  aliases: {
    'Gemini 1.5 Pro': 'gemini-1-5-pro-sept-2024',
    'GPT-4o': 'gpt-4o-aug-2024',
    'Phi-3.5V': 'phi-3-5-vision-instruct',
  },
  parts: {
    classifieds: { name: 'Classifieds', unit: '%', better: 'higher' },
    gitlab: { name: 'GitLab', unit: '%', better: 'higher' },
    map: { name: 'Map', unit: '%', better: 'higher' },
    reddit: { name: 'Reddit', unit: '%', better: 'higher' },
    shoppingAdmin: { name: 'Shopping (Admin)', unit: '%', better: 'higher' },
    shopping: { name: 'Shopping', unit: '%', better: 'higher' },
  },
  stats: {
    intermediateScore: { name: 'Intermediate QA accuracy', unit: '%', better: 'higher' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const main = tbls.find(
      (g) => g.length >= 40 && g[0]?.[0] === 'Model' && g[0]?.[1] === 'Task Domain' && g[0]?.[2] === 'Final Score',
    );
    if (!main) throw new Error('VideoWebArena Table 6 not found');

    const rows: LeaderboardRow[] = [];
    let current = '';
    let metrics: Record<string, number> = {};

    for (const r of main.slice(1)) {
      const mCell = r[0]?.trim();
      const domain = r[1]?.trim();
      if (mCell && mCell !== current) {
        current = mCell;
        metrics = {};
      }
      if (!current || !domain) continue;

      if (domain === 'Total') {
        const score = pct(r[2]);
        const inter = pct(r[3]);
        const steps = pct(r[4]);
        if (score === undefined) continue;
        if (inter !== undefined) metrics.intermediateScore = inter;
        if (steps !== undefined) metrics.steps = steps;

        let model = current;
        let setting: string | undefined;
        if (current.startsWith('Gemini 1.5 Pro')) {
          model = 'Gemini 1.5 Pro';
          setting = 'Video Agent';
        } else if (current.startsWith('GPT4-o Summary Agent')) {
          model = 'GPT-4o';
          setting = 'Summary Agent';
        } else if (current.startsWith('GPT4-o Frame Agent')) {
          model = 'GPT-4o';
          setting = current.replace(/^GPT4-o\s+/, '');
        } else if (current.startsWith('Phi-3.5V')) {
          model = 'Phi-3.5V';
          setting = current.replace(/^Phi-3\.5V\s*/, '').replace(/^\(|\)$/g, '');
        }

        rows.push({
          model,
          ...(setting ? { setting } : {}),
          score,
          metrics: { ...metrics },
        });
        metrics = {};
      } else if (DOMAIN_KEY[domain]) {
        const v = pct(r[2]);
        if (v !== undefined) metrics[DOMAIN_KEY[domain]] = v;
      }
    }
    if (rows.length < 6) throw new Error(`VideoWebArena parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
