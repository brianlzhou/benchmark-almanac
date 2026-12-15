// AutoGEEval Plus (AutoGEEval++): geospatial Google Earth Engine code generation benchmark.
// Reads `const testResults = [...]` statically from GeoCode-Leaderboard/script.js and extracts AutoGEEval++
// Pass@1 (%), keeping Pass@3 and Pass@5 as stats. Rows evaluated only on AutoGEEval v1 (autogeevalpp.pass1 null)
// are skipped so v1 scores never mix into AutoGEEval Plus.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://szx-0633.github.io/GeoCode-Leaderboard/';
const FEED = `${PAGE}script.js`;

interface GeoEntry {
  model: string;
  type?: string;
  autogeevalpp?: { pass1: number | null; pass3: number | null; pass5: number | null };
}

function parseSingleQuotedArray(src: string): GeoEntry[] {
  const m = src.match(/const\s+testResults\s*=\s*(\[[\s\S]*?\]);/);
  if (!m) throw new Error('GeoCode-Leaderboard testResults array not found');
  const json = m[1]
    .replace(/\/\/[^\n]*/g, '')
    .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, s: string) => JSON.stringify(s.replace(/\\'/g, "'")))
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
    .replace(/,(\s*[}\]])/g, '$1');
  return JSON.parse(json) as GeoEntry[];
}

const board: Leaderboard = {
  benchmark: 'autogeeval-plus',
  url: PAGE,
  feed: `${FEED} (testResults autogeevalpp Pass@1)`,
  terms: 'Public GitHub Pages leaderboard for AutoGEEval and AutoGEEval++. Robots.txt returns 404 and the site states no separate reuse restriction.',
  aliases: {
    'Claude3.7-Sonnet': 'claude-3-7-sonnet',
    'DeepSeek-V3-1226': 'deepseek-v3',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'DeepSeek-R1-0120': 'deepseek-r1',
    'Gemini2.5-Flash-0520': 'gemini-2-5-flash-may-2025',
  },
  stats: {
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher' },
    passAt5: { name: 'Pass@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const entries = parseSingleQuotedArray(js);
    const rows: LeaderboardRow[] = [];
    for (const e of entries) {
      const pp = e.autogeevalpp;
      if (!e.model || typeof pp?.pass1 !== 'number' || !Number.isFinite(pp.pass1)) continue;
      // Fix the board's spelling typo "o4-minii-medium" so it resolves to o4-mini with setting medium.
      const normalized = e.model.replace(/^o4-minii-/i, 'o4-mini-');
      const metrics: Record<string, number> = {};
      if (typeof pp.pass3 === 'number' && Number.isFinite(pp.pass3)) metrics.passAt3 = pp.pass3;
      if (typeof pp.pass5 === 'number' && Number.isFinite(pp.pass5)) metrics.passAt5 = pp.pass5;
      const open = e.type === 'open-source' ? true : e.type === 'proprietary' ? false : undefined;
      rows.push({
        model: guardSnapshot(normalized),
        score: pp.pass1,
        open,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`AutoGEEval Plus expected >= 15 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
