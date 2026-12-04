// AudioFC v1.0 (Liquid AI) evaluates function calling from spoken English requests across 1,000 scenarios
// and 8 tasks under 20 candidate tools with GPT-5.4 as judge. Headline scores use Limited scoring,
// with Continued scoring and per-task accuracy reported alongside.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://www.liquid.ai/blog/audio-fc-v1.0';

const TASK_KEYS = [
  'singleTurnSingle',
  'multiTurnSingle',
  'singleTurnParallel',
  'multiTurnParallel',
  'sequentialDependent',
  'clarificationRequired',
  'confirmationRequired',
  'noApplicableTool',
] as const;

const decodeEntities = (s: string): string =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'");

const stripTags = (s: string): string => decodeEntities(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'audio-fc',
  url: URL,
  feed: URL,
  terms: 'Liquid AI publishes the AudioFC v1.0 evaluation results publicly on liquid.ai/blog/audio-fc-v1.0 and Hugging Face under CC BY 4.0. Results are credited to Liquid AI.',
  parts: {
    singleTurnSingle: { name: 'Single-turn single call', unit: '%', better: 'higher' },
    multiTurnSingle: { name: 'Multi-turn single call', unit: '%', better: 'higher' },
    singleTurnParallel: { name: 'Single-turn parallel calls', unit: '%', better: 'higher' },
    multiTurnParallel: { name: 'Multi-turn parallel calls', unit: '%', better: 'higher' },
    sequentialDependent: { name: 'Sequential dependent calls', unit: '%', better: 'higher' },
    clarificationRequired: { name: 'Clarification required', unit: '%', better: 'higher' },
    confirmationRequired: { name: 'Confirmation required', unit: '%', better: 'higher' },
    noApplicableTool: { name: 'No applicable tool', unit: '%', better: 'higher' },
  },
  stats: {
    continued: { name: 'Continued scoring', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const dateMatch = html.match(/"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})"/);
    const date = dateMatch?.[1] ?? '2026-12-02';

    // Parse per-task table from the blog HTML
    const taskMap = new Map<string, Record<string, number>>();
    for (const tb of html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)) {
      if (!tb[1].includes('Single-turn single call (n=320)')) continue;
      for (const tr of tb[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const cells = [...tr[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => stripTags(c[1]));
        if (cells.length !== TASK_KEYS.length + 1 || cells[0] === 'Model') continue;
        const nums = cells.slice(1).map((v) => Number.parseFloat(v));
        if (nums.every(Number.isFinite)) {
          const parts: Record<string, number> = {};
          TASK_KEYS.forEach((k, i) => {
            parts[k] = nums[i];
          });
          taskMap.set(cells[0], parts);
        }
      }
    }

    // Parse overall Limited / Continued table embedded in the accessible iframe srcDoc
    const overallMatch = html.match(/Continued&lt;\/th&gt;&lt;\/tr&gt;&lt;\/thead&gt;[\s\S]*?&lt;tbody&gt;([\s\S]*?)&lt;\/tbody&gt;/);
    if (!overallMatch) throw new Error('Could not find AudioFC overall performance table');
    const tbody = decodeEntities(overallMatch[1]);

    const rows: LeaderboardRow[] = [];
    for (const tr of tbody.matchAll(/<tr>\s*<th[^>]*>([\s\S]*?)<\/th>\s*<td>([\d.]+)<\/td>\s*<td>([\d.]+)<\/td>\s*<\/tr>/g)) {
      const rawName = stripTags(tr[1]);
      const limited = Number.parseFloat(tr[2]);
      const continued = Number.parseFloat(tr[3]);
      if (!rawName || !Number.isFinite(limited)) continue;

      const paramMatch = rawName.match(/\(([\d.]+)B\)\s*$/);
      const model = rawName.replace(/\s*\([\d.]+B\)\s*$/, '').trim();
      const params = paramMatch ? Number.parseFloat(paramMatch[1]) : undefined;

      const metrics: Record<string, number> = {
        ...(taskMap.get(model) ?? {}),
        ...(Number.isFinite(continued) ? { continued } : {}),
      };
      rows.push({
        model,
        score: limited,
        setting: '20 candidate tools',
        date,
        ...(params !== undefined && Number.isFinite(params) ? { params } : {}),
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`AudioFC returned only ${rows.length} rows`);
    return rows;
  },
};
export default board;
