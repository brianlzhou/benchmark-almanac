import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const url = 'https://embodiedeval.github.io/';
const feed = url + 'website/data/embodiedeval_data.json';
const labels = {
  attr_qa_sr: 'Attribute questions',
  spatial_qa_sr: 'Spatial questions',
  nav_sr: 'Navigation',
  nav_gcs: 'Navigation goal completion',
  nav_spl: 'Navigation SPL',
  obj_inter_sr: 'Object interaction',
  obj_inter_gcs: 'Object interaction goal completion',
  obj_inter_spl: 'Object interaction SPL',
  social_inter_sr: 'Social interaction',
  social_inter_gcs: 'Social interaction goal completion',
  social_inter_spl: 'Social interaction SPL',
  overall_sr: 'Overall success',
  overall_gcs: 'Overall goal completion',
};
const keys = Object.keys(labels) as (keyof typeof labels)[];
const parts = keys.filter((k) => k !== 'overall_sr' && k.endsWith('_sr'));
const stat = (name: string) => ({ name, unit: '%', better: 'higher' as const });
// Table 2 of arXiv:2501.11858v2 lists different values for three models. Keep all 13
// measurements in the report's column order, and rank only by each current site result.
// HTML SHA-256: 6ba90296e8b3ac397c7f034720f828ff2871320eb6a316349dbf5e6341b5649c
const paper = new Map([
  ['GPT-4o', [35.79, 32.69, 31.03, 42.53, 22.23, 10.11, 24.25, 5.94, 11.76, 26.72, 6.74, 25.0, 32.42]],
  ['Gemini-Pro', [27.37, 9.62, 17.24, 25.86, 9.78, 4.49, 12.36, 3.0, 5.88, 18.14, 3.44, 14.33, 19.26]],
  ['Qwen-VL-Max', [37.89, 17.31, 24.14, 30.03, 16.87, 7.87, 24.91, 5.62, 8.82, 22.06, 6.86, 21.04, 28.07]],
]);
const names = new Map([
  ['GPT-4o-Mini', 'GPT-4o mini (snapshot unspecified)'],
  ['Gemini-Flash', 'Gemini 1.5 Flash (snapshot unspecified)'],
  ['Gemini-Pro', 'Gemini 1.5 Pro (snapshot unspecified)'],
  ['Qwen-VL-Max', 'Qwen-VL-Max (snapshot unspecified)'],
  ['Qwen-VL-Plus', 'Qwen-VL-Plus (snapshot unspecified)'],
]);
export function embodiedRows(data: unknown): LeaderboardRow[] {
  if (!Array.isArray(data)) throw new Error('EmbodiedEval: expected leaderboard array');
  const out: LeaderboardRow[] = [];
  for (const item of data) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.model !== 'string' ||
      !item.model.trim() ||
      item.model !== item.model.trim()
    )
      throw new Error('EmbodiedEval: invalid model');
    if (item.model === 'Random' || item.model === 'Human') continue;
    if (Object.keys(item).length !== keys.length + 1) throw new Error('EmbodiedEval: changed columns');
    const metrics: Record<string, number> = {};
    const extra = paper.get(item.model);
    for (const [i, key] of keys.entries()) {
      const x: unknown = item[key];
      if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 100)
        throw new Error('EmbodiedEval: invalid ' + key);
      if (key !== 'overall_sr') metrics[key] = x;
      if (extra) metrics['paper_' + key] = extra[i];
    }
    const model = names.get(item.model) ?? guardFrontierSnapshot(item.model);
    const size = item.model.match(/-(\d+(?:\.\d+)?)B(?:-|$)/i);
    out.push({ model, score: item.overall_sr, metrics, ...(size ? { params: Number(size[1]) } : {}) });
  }
  return checkedRows(out, 20, 'EmbodiedEval');
}
const board: Leaderboard = {
  benchmark: 'embodiedeval',
  url,
  feed,
  terms:
    'The authors publish the leaderboard as JSON on GitHub Pages. Table 2 of arXiv:2501.11858v2 supplies separate comparisons for three models.',
  headline:
    'The leaderboard reports the percentage of tasks the agent completes. Goal completion credits partial progress. SPL weights success by path length. GPT-4o, Gemini Pro and Qwen-VL-Max differ from the paper. The paper columns preserve those results separately.',
  parts: Object.fromEntries(parts.map((k) => [k, labels[k]])),
  stats: {
    ...Object.fromEntries(
      keys.filter((k) => k !== 'overall_sr' && !parts.includes(k)).map((k) => [k, stat(labels[k])]),
    ),
    ...Object.fromEntries(keys.map((k) => ['paper_' + k, stat('Paper · ' + labels[k])])),
  },
  async fetch() {
    return embodiedRows(await fetchJson<unknown>(feed));
  },
};
export default board;
