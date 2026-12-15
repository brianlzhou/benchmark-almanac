// M3CoT (ACL 2024): multi-domain, multi-step, multi-modal Chain-of-Thought benchmark across Science, Commonsense, and Math.
// Reads the live leaderboard-data.js array at lightchen233.github.io/m3cot.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://lightchen233.github.io/m3cot.github.io/leaderboard.html';
const FEED = 'https://lightchen233.github.io/m3cot.github.io/javascript/leaderboard-data.js';

interface M3Row {
  Model?: string;
  Prompt?: string;
  Setting?: string;
  Size?: string;
  Total?: number;
  Lang?: number;
  Natural?: number;
  Social?: number;
  Physical?: number;
  SocialC?: number;
  Temporal?: number;
  Algebra?: number;
  Geometry?: number;
  Theory?: number;
}

const PARTS = [
  ['Lang', 'lang', 'Language science'],
  ['Natural', 'natural', 'Natural science'],
  ['Social', 'social', 'Social science'],
  ['Physical', 'physical', 'Physical commonsense'],
  ['SocialC', 'socialC', 'Social commonsense'],
  ['Temporal', 'temporal', 'Temporal commonsense'],
  ['Algebra', 'algebra', 'Algebra'],
  ['Geometry', 'geometry', 'Geometry'],
  ['Theory', 'theory', 'Math theory'],
] as const;

const board: Leaderboard = {
  benchmark: 'm3cot',
  url: URL,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by the M3CoT authors.',
  parts: Object.fromEntries(PARTS.map(([, k, name]) => [k, { name, group: 'Topic' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const start = js.indexOf('[');
    const end = js.lastIndexOf(']');
    if (start < 0 || end <= start) throw new Error('M3CoT leaderboard array not found');
    const data = JSON.parse(js.slice(start, end + 1)) as M3Row[];
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      let raw = r.Model?.trim();
      if (!raw || typeof r.Total !== 'number' || !Number.isFinite(r.Total)) continue;
      if (/^(random|human|majority|oracle)$/i.test(raw)) continue;
      // Upstream leaderboard-data.js row #15 labels the 13B Direct entry as "LLaVA-V1.5-7B" with Size "13".
      if (raw === 'LLaVA-V1.5-7B' && r.Size?.trim() === '13') raw = 'LLaVA-V1.5-13B';
      const isFinetuned = /fine[- ]?tun/i.test(r.Setting ?? '');
      // Do not credit fine-tuned checkpoints to stock base model IDs via setting.
      const model = isFinetuned ? `${raw}-finetuned` : guardUndated(raw);
      const settingParts = [r.Prompt, isFinetuned ? undefined : r.Setting].filter((s) => s && s !== '-');
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS) {
        const v = r[col];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = v;
      }
      const paramsNum = Number(r.Size);
      rows.push({
        model,
        score: r.Total,
        ...(settingParts.length ? { setting: settingParts.join(', ') } : {}),
        ...(Number.isFinite(paramsNum) && paramsNum > 0 ? { params: paramsNum } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`M3CoT returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
