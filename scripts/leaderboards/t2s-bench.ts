import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://t2s-bench.github.io/T2S-Bench-Page/#leaderboard';
const FEED = 'https://t2s-bench.github.io/T2S-Bench-Page/data/results/model_scores_structure.js';

interface T2sEntry {
  Model: string;
  Date?: string;
  Overall_Node?: number;
  Overall_Link?: number;
  CS_Node?: number;
  CS_Link?: number;
  Eco_Node?: number;
  Eco_Link?: number;
  Environ_Node?: number;
  Environ_Link?: number;
  Life_Node?: number;
  Life_Link?: number;
  Phy_Node?: number;
  Phy_Link?: number;
  Social_Node?: number;
  Social_Link?: number;
}

function resolveT2sName(model: string, date?: string): { model: string; setting?: string } {
  const m = model.trim();
  const d = (date ?? '').trim();
  if (/^Gemini-2\.5-Pro$/i.test(m) && d === '2025-06') return { model: 'gemini-2.5-pro-2025-06' };
  if (/^Gemini-2\.5-Flash$/i.test(m) && d === '2025-06') return { model: 'gemini-2.5-flash-2025-06' };
  if (/^Gemini-2\.0-Flash$/i.test(m) && d === '2025-02') return { model: 'gemini-2.0-flash-2025-02' };
  if (/^GPT-4o$/i.test(m) && d === '2024-05') return { model: 'gpt-4o-2024-05-13' };
  if (/^DeepSeek-R1$/i.test(m) && d === '2025-05') return { model: 'DeepSeek-R1-0528' };
  if (/^DeepSeek-reasoner\s*\(R1\)$/i.test(m) && d === '2025-05') return { model: 'DeepSeek-R1-0528', setting: 'API reasoner' };
  if (/^Mistral-Large-Instruct$/i.test(m) && d === '2024-11') return { model: 'Mistral-Large-Instruct-2411' };
  return { model: guardSnapshot(m) };
}

const board: Leaderboard = {
  benchmark: 't2s-bench',
  url: URL,
  feed: FEED,
  headline: 'Overall Link F1 on T2S-Bench-E2E, the leaderboard primary ranking metric, with Overall Node Similarity in stats.',
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'gemini-2.5-pro-2025-06': 'gemini-2-5-pro-jun-2025',
    'gemini-2.5-flash-2025-06': 'gemini-2-5-flash-jun-2025',
    'gemini-2.0-flash-2025-02': 'gemini-2-0-flash-feb-2025',
    'Mistral-Large-Instruct-2411': 'mistral-large-2-nov-2024',
    'Claude-Haiku-3': 'claude-3-haiku',
    'Ministral-3-14B-Instruct': 'ministral-3-14b',
    'Ministral-8B-Instruct': 'ministral-8b',
    'Mistral-Small-3.2-24B-Instruct': 'mistral-small-3-2',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
  },
  parts: {
    cs_link: { name: 'Computer Science (Link F1)', group: 'Domain' },
    eco_link: { name: 'Economic Science (Link F1)', group: 'Domain' },
    environ_link: { name: 'Environment Science (Link F1)', group: 'Domain' },
    life_link: { name: 'Life Science (Link F1)', group: 'Domain' },
    phy_link: { name: 'Physical Science (Link F1)', group: 'Domain' },
    social_link: { name: 'Social Science (Link F1)', group: 'Domain' },
  },
  stats: {
    overall_node: { name: 'Overall Node Similarity', unit: '%', better: 'higher' },
    cs_node: { name: 'Computer Science Node Similarity', unit: '%', better: 'higher' },
    eco_node: { name: 'Economic Science Node Similarity', unit: '%', better: 'higher' },
    environ_node: { name: 'Environment Science Node Similarity', unit: '%', better: 'higher' },
    life_node: { name: 'Life Science Node Similarity', unit: '%', better: 'higher' },
    phy_node: { name: 'Physical Science Node Similarity', unit: '%', better: 'higher' },
    social_node: { name: 'Social Science Node Similarity', unit: '%', better: 'higher' },
  },
  async fetch() {
    const js = await fetchText(FEED);
    const data = jsonAfter<T2sEntry[]>(js, 'score_table_structure =');
    const rows: LeaderboardRow[] = [];

    for (const r of data) {
      if (!r.Model || typeof r.Overall_Link !== 'number') continue;
      const resolved = resolveT2sName(r.Model, r.Date);
      const metrics: Record<string, number> = {};
      const map: [string, keyof T2sEntry][] = [
        ['overall_node', 'Overall_Node'],
        ['cs_link', 'CS_Link'],
        ['eco_link', 'Eco_Link'],
        ['environ_link', 'Environ_Link'],
        ['life_link', 'Life_Link'],
        ['phy_link', 'Phy_Link'],
        ['social_link', 'Social_Link'],
        ['cs_node', 'CS_Node'],
        ['eco_node', 'Eco_Node'],
        ['environ_node', 'Environ_Node'],
        ['life_node', 'Life_Node'],
        ['phy_node', 'Phy_Node'],
        ['social_node', 'Social_Node'],
      ];
      for (const [k, field] of map) {
        const v = r[field];
        if (typeof v === 'number') metrics[k] = v;
      }

      const row: LeaderboardRow = {
        model: resolved.model,
        score: r.Overall_Link,
        metrics,
      };
      if (resolved.setting) row.setting = resolved.setting;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No T2S-Bench rows parsed');
    return rows;
  },
};

export default board;
