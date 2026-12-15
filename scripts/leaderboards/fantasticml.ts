// FantasticML evaluates frontier coding agents on 48 expert-verified ML research questions across 7 areas.
// The official leaderboard page publishes the mean task score out of 100, count above human SOTA,
// best agent result count, and area breakdowns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, num } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://fantastic-ml.com/leaderboard/';

const AREA_KEYS = [
  'languageModels',
  'roboticsRl',
  'mlSystems',
  'generativeVision',
  'aiScience',
  'aiEngineering',
  'theoryRobustness',
] as const;

const stripTags = (s: string): string => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'fantasticml',
  url: URL,
  feed: URL,
  terms: 'FantasticML publishes its public leaderboard HTML at fantastic-ml.com/leaderboard/. Results are credited to the FantasticML authors.',
  notModels: /^Human SOTA$/i,
  parts: {
    multiAgentRl: { name: 'Multi-Agent RL', unit: 'score', better: 'higher' },
    realTimeActionChunking: { name: 'Real-Time Action Chunking', unit: 'score', better: 'higher' },
    languageModels: { name: 'Language Models', unit: 'score', better: 'higher' },
    roboticsRl: { name: 'Robotics and Reinforcement Learning', unit: 'score', better: 'higher' },
    mlSystems: { name: 'ML Systems and Efficiency', unit: 'score', better: 'higher' },
    generativeVision: { name: 'Generative Models and Vision', unit: 'score', better: 'higher' },
    aiScience: { name: 'AI for Science', unit: 'score', better: 'higher' },
    aiEngineering: { name: 'AI for Engineering', unit: 'score', better: 'higher' },
    theoryRobustness: { name: 'Interpretability, Theory and Robustness', unit: 'score', better: 'higher' },
  },
  stats: {
    aboveSota: { name: 'Tasks above human SOTA', unit: 'count', better: 'higher' },
    bestAgentResult: { name: 'Best agent result count', unit: 'count', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);

    // Parse "By area" table first so area scores can be joined onto each model row
    const areaMap = new Map<string, Record<string, number>>();
    const areaTable = html.match(/<table class="tbl areas">[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/);
    if (areaTable) {
      for (const m of areaTable[1].matchAll(/<tr(?:\s+class="([^"]*)")?>([\s\S]*?)<\/tr>/g)) {
        if (m[1]?.includes('ref')) continue;
        const th = m[2].match(/<th[^>]*>([\s\S]*?)<\/th>/);
        if (!th) continue;
        const model = stripTags(th[1]);
        const nums = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => Number.parseFloat(stripTags(c[1])));
        if (nums.length === AREA_KEYS.length && nums.every(Number.isFinite)) {
          const parts: Record<string, number> = {};
          AREA_KEYS.forEach((k, i) => {
            parts[k] = nums[i];
          });
          areaMap.set(model, parts);
        }
      }
    }

    const taskTable = tables(html).find(t => t[0]?.[0]?.text === 'Task' && t[0][1]?.text === 'Human SOTA');
    const rankTable = html.match(/<table class="rank">[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/);
    if (!rankTable) throw new Error('Could not find FantasticML rank table');

    const rows: LeaderboardRow[] = [];
    for (const m of rankTable[1].matchAll(/<tr(?:\s+class="([^"]*)")?>([\s\S]*?)<\/tr>/g)) {
      if (m[1]?.includes('ref')) continue;
      const th = m[2].match(/<th[^>]*>([\s\S]*?)<\/th>/);
      if (!th) continue;
      const model = stripTags(th[1]);
      const tds = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => stripTags(c[1]));
      // tds: [rank, mean, axis, aboveSota ("34 of 48"), bestAgentResult ("18")]
      const score = Number.parseFloat(tds[1] ?? '');
      if (!model || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = { ...(areaMap.get(model) ?? {}) };
      const aboveMatch = (tds[3] ?? '').match(/^(\d+)\s+of\s+\d+/);
      if (aboveMatch) metrics.aboveSota = Number.parseInt(aboveMatch[1], 10);
      const column = taskTable?.[0].findIndex(c => c.text === model) ?? -1;
      if (taskTable && column >= 3) {
        for (const row of taskTable.slice(1)) {
          const value = num(row[column]?.text);
          if (value === undefined) continue;
          if (row[0]?.text === 'Multi-Agent RL') metrics.multiAgentRl = value;
          if (row[0]?.text === 'Real-Time Action Chunking') metrics.realTimeActionChunking = value;
        }
      }
      const bestMatch = (tds[4] ?? '').match(/^(\d+)$/);
      if (bestMatch) metrics.bestAgentResult = Number.parseInt(bestMatch[1], 10);

      rows.push({
        model,
        score,
        setting: 'highest reasoning effort',
        date: '2026-12-02',
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`FantasticML returned only ${rows.length} rows`);
    return rows;
  },
};
export default board;
