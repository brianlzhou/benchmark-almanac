// OneIG-Bench: omni-dimensional nuanced evaluation of image generation across Alignment, Text, Reasoning, Style,
// and Diversity (0–1). Parses the inline radarData array on https://oneig-bench.github.io/ (EN headline + ZH overall).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://oneig-bench.github.io/';
const AXES = ['alignment', 'text', 'reasoning', 'style', 'diversity'] as const;

const board: Leaderboard = {
  benchmark: 'oneig-bench',
  static: 'paper',
  url: PAGE,
  feed: PAGE,
  headline: 'Overall EN score: mean of Alignment, Text, Reasoning, Style, and Diversity (0–1)',
  terms: 'Published by the OneIG-Bench authors on oneig-bench.github.io; source attribution applies.',
  parts: {
    alignment: { name: 'Alignment', group: 'Dimension (EN)' },
    text: { name: 'Text rendering', group: 'Dimension (EN)' },
    reasoning: { name: 'Reasoning', group: 'Dimension (EN)' },
    style: { name: 'Style', group: 'Dimension (EN)' },
    diversity: { name: 'Diversity', group: 'Dimension (EN)' },
    zhOverall: { name: 'OneIG-Bench-ZH overall', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const marker = 'const radarData =';
    const idx = html.indexOf(marker);
    if (idx < 0) throw new Error('OneIG-Bench radarData literal not found');
    const arrStart = html.indexOf('[', idx + marker.length);
    const blocks = jsLiteral<Record<string, number[]>[]>(html, arrStart);
    const enBlock = blocks[0];
    const zhBlock = blocks[4] ?? {};
    if (!enBlock || !Object.keys(enBlock).length) throw new Error('OneIG-Bench EN radar block empty');

    const zhAvg = new Map<string, number>();
    for (const [k, vals] of Object.entries(zhBlock)) {
      if (Array.isArray(vals) && vals.length === 5 && vals.every((v) => typeof v === 'number' && Number.isFinite(v))) {
        zhAvg.set(k.trim().toLowerCase(), +(vals.reduce((a, b) => a + b, 0) / 5).toFixed(4));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, vals] of Object.entries(enBlock)) {
      if (!Array.isArray(vals) || vals.length !== 5 || !vals.every((v) => typeof v === 'number' && Number.isFinite(v))) continue;
      const cleanName = rawModel.trim();
      const score = +(vals.reduce((a, b) => a + b, 0) / 5).toFixed(4);
      const metrics: Record<string, number> = {};
      AXES.forEach((axis, i) => {
        metrics[axis] = vals[i];
      });
      const zh = zhAvg.get(cleanName.toLowerCase());
      if (zh !== undefined) metrics.zhOverall = zh;
      rows.push({
        model: guardSnapshot(cleanName),
        score,
        metrics,
      });
    }
    return checked(rows, 25);
  },
};

export default board;
