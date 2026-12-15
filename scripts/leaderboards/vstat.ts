// VSTAT (NYU and KAIST): Visual State Tracking Benchmark across 834 videos and 1,500 questions.
// Parses const leaderboardRows from site.js without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://vision-x-nyu.github.io/vstat-site/';

const PARTS: [string, string, string][] = [
  ['count', 'Count', 'Element'],
  ['location', 'Location', 'Element'],
  ['attribute', 'Attribute', 'Element'],
  ['atomic', 'Atomic', 'Structure'],
  ['sequence', 'Sequence', 'Structure'],
  ['set', 'Set', 'Structure'],
  ['dictionary', 'Dictionary', 'Structure'],
  ['youtube', 'YouTube', 'Source'],
  ['synthetic', 'Synthetic', 'Source'],
  ['recorded', 'Recorded', 'Source'],
];

interface VstatRow {
  method?: string;
  avg?: number;
  kind?: string;
  [k: string]: unknown;
}

const board: Leaderboard = {
  benchmark: 'vstat',
  url: `${PAGE}#results`,
  feed: `${PAGE}site.js (leaderboardRows)`,
  terms: 'Public static GitHub Pages leaderboard published by NYU VisionX and KAIST.',
  notModels: /^Chance level\b/i,
  parts: Object.fromEntries(PARTS.map(([k, name, group]) => [k, { name, group, unit: 'score' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const src = html.match(/<script[^>]*src="(site\.js[^"]*)"/i)?.[1] ?? 'site.js';
    const js = await fetchText(new URL(src, PAGE).href);
    const at = js.indexOf('const leaderboardRows =');
    if (at < 0) throw new Error('VSTAT leaderboardRows not found in site.js');
    const list = jsLiteral<VstatRow[]>(js, js.indexOf('[', at));
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      if (r.kind === 'human' || r.kind === 'baseline') continue;
      const rawMethod = r.method?.trim();
      const score = r.avg;
      if (!rawMethod || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const settingMatch = rawMethod.match(/^(.+?)\s*\((low|medium|high|xhigh|max)\)$/i);
      const rawModel = settingMatch ? settingMatch[1].trim() : rawMethod;
      const setting = settingMatch ? settingMatch[2].toLowerCase() : undefined;
      const metrics: Record<string, number> = {};
      for (const [k] of PARTS) {
        const v = r[k];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[k] = v;
      }
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`VSTAT has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
