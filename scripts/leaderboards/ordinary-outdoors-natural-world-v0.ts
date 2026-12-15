// Ordinary Outdoors: Natural World (v0) by terrain360: 418 outdoor photos / 946 multiple-choice questions.
// Reads aggregate scores only from the Hugging Face dataset card README.md (eval-only license; never re-hosts photos).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://huggingface.co/datasets/terrain360/ordinary-outdoors-natural-world#results';
const FEED = 'https://huggingface.co/datasets/terrain360/ordinary-outdoors-natural-world/raw/main/README.md';

const board: Leaderboard = {
  benchmark: 'ordinary-outdoors-natural-world-v0',
  url: URL,
  feed: FEED,
  terms: 'terrain360 publishes Ordinary Outdoors v0 under an evaluation-only license. This importer reads aggregate leaderboard percentages only from the public dataset card README.',
  notModels: /^Always the most common answer$/i,
  parts: {
    sunSide: { name: 'Sun side', group: 'Question type', unit: '%' },
    compassDirection: { name: 'Compass direction', group: 'Question type', unit: '%' },
    season: { name: 'Season', group: 'Question type', unit: '%' },
    sunHeight: { name: 'Sun height', group: 'Question type', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /All four types/i.test(c)) && t[0]?.some((c) => /Sun side/i.test(c)),
    );
    if (!tbl) throw new Error('Ordinary Outdoors v0 results table not found in README.md');
    const head = tbl[0];
    const iMacro = head.findIndex((c) => /All four types/i.test(c));
    const iSun = head.findIndex((c) => /Sun side/i.test(c));
    const iComp = head.findIndex((c) => /Compass direction/i.test(c));
    const iSeason = head.findIndex((c) => /Season/i.test(c));
    const iHeight = head.findIndex((c) => /Sun height/i.test(c));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[0]?.trim();
      if (!model || /^Always the most common answer$/i.test(model)) continue;
      const macroCell = r[iMacro] ?? '';
      const score = num(macroCell);
      if (score === undefined) continue;
      const ci = macroCell.match(/\(([0-9.]+)\s+to\s+([0-9.]+)\)/i);
      const low = ci ? Number(ci[1]) : undefined;
      const high = ci ? Number(ci[2]) : undefined;
      const metrics: Record<string, number> = {};
      const sun = iSun >= 0 ? num(r[iSun]) : undefined;
      const comp = iComp >= 0 ? num(r[iComp]) : undefined;
      const season = iSeason >= 0 ? num(r[iSeason]) : undefined;
      const height = iHeight >= 0 ? num(r[iHeight]) : undefined;
      if (sun !== undefined) metrics.sunSide = sun;
      if (comp !== undefined) metrics.compassDirection = comp;
      if (season !== undefined) metrics.season = season;
      if (height !== undefined) metrics.sunHeight = height;
      rows.push({
        model,
        score,
        ...(low !== undefined && high !== undefined && low <= high ? { low, high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Ordinary Outdoors v0 returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
