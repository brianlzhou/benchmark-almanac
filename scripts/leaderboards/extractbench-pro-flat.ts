// ExtractBench Pro Flat tests structured extraction of directly readable values across 100 PDFs.
// Reads the official Results markdown table from the datalab-to/extractbenchpro-flat dataset card.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://huggingface.co/datasets/datalab-to/extractbenchpro-flat/raw/main/README.md';

const board: Leaderboard = {
  benchmark: 'extractbench-pro-flat',
  url: 'https://huggingface.co/datasets/datalab-to/extractbenchpro-flat',
  feed: FEED,
  terms: 'Datalab releases ExtractBench Pro Flat under Apache 2.0 at https://huggingface.co/datasets/datalab-to/extractbenchpro-flat/blob/main/LICENSE.',
  stats: {
    usdPer1kPages: { name: 'Cost per 1,000 pages', unit: 'usd', better: 'lower' },
    coverage: { name: 'Coverage', unit: '%', better: 'higher' },
    misread: { name: 'Misread rate', unit: '%', better: 'lower' },
    unfound: { name: 'Unfound rate', unit: '%', better: 'lower' },
    fabricated: { name: 'Fabricated rate', unit: '%', better: 'lower' },
    inventedItem: { name: 'Invented item rate', unit: '%', better: 'lower' },
    inventedField: { name: 'Invented field rate', unit: '%', better: 'lower' },
  },
  async fetch() {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find(
      (t) => t[0]?.[0]?.toLowerCase() === 'system' && t[0]?.[3]?.toLowerCase() === 'accuracy',
    );
    if (!table) throw new Error('ExtractBench Pro Flat results table missing');
    const rows: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const [sys, rawSetting, priceStr, accStr, covStr, misStr, unfStr, fabStr, invItemStr, invFieldStr] = cells;
      const score = num(accStr);
      if (!sys || score === undefined) continue;
      let model: string;
      let harness: string | undefined;
      let setting: string | undefined;
      if (sys === 'Codex') {
        harness = 'Codex';
        const m = rawSetting.match(/^(.+?)\s*\(([^)]+)\)$/);
        model = m ? m[1].trim() : rawSetting.trim();
        setting = m ? `${m[2].trim()} effort` : undefined;
      } else if (sys === 'Claude Code') {
        harness = 'Claude Code';
        model = /^Claude /i.test(rawSetting) ? rawSetting.trim() : `Claude ${rawSetting.trim()}`;
      } else {
        model = `${sys} ${rawSetting}`.trim();
      }
      const metrics: Record<string, number> = {};
      const pairs: [string, string | undefined][] = [
        ['usdPer1kPages', priceStr],
        ['coverage', covStr],
        ['misread', misStr],
        ['unfound', unfStr],
        ['fabricated', fabStr],
        ['inventedItem', invItemStr],
        ['inventedField', invFieldStr],
      ];
      for (const [k, v] of pairs) {
        const n = num(v);
        if (n !== undefined) metrics[k] = n;
      }
      rows.push({ model, score, harness, setting, metrics });
    }
    return checked(rows, 10);
  },
};

export default board;
