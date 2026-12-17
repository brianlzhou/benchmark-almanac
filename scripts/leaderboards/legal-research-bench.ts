// Vals publishes both editions under the Legal Research Bench name.
import type { Leaderboard } from './types.ts';
import { VALS_ALIASES, valsPage, valsView, VALS_LATENCY_CHART } from './vals-index.ts';
import { VALS_DETAILS_STATS } from '../lib/boards/vals-details.ts';
import { editions, legalAreaPath, legalResearchParts, legalResearchRows, type Shard } from '../lib/boards/vals-legal-research.ts';
import { tables } from '../lib/html.ts';
import { makeResolver } from '../lib/models.ts';
import { dataPath, fetchJson, fetchText, readJson } from '../lib/util.ts';

export function legalResearchBoard(benchmark: keyof typeof editions): Leaderboard {
  const { slug, version } = editions[benchmark];
  const url = valsPage(slug);
  // Each name matches two catalog IDs with the same release date. Keep the ID
  // tied to the board's original model link in each case.
  const aliases = { ...VALS_ALIASES, 'GLM Legal': 'glm-legal', 'Mistral Large 4 Preview': 'mistral-large-4-preview' };
  return {
    benchmark,
    url,
    feed: url + ' (v' + version + ' All-Pass table, inline aggregate charts and whole-percent heatmaps)' +
      (version === '1' ? '. Four repriced entries retain their December 9, 2026 costs.' : ''),
    terms: 'Vals AI publishes these aggregate scores. Its robots.txt allows this path. The footer says “All rights reserved.”',
    headline: 'Vals AI reports the All-Pass percentage on the v' + version + ' dataset. Scores across v1 and v2 are not comparable.',
    headlineFromFeed: true,
    chart: { ...VALS_LATENCY_CHART, title: 'All-Pass against latency', y: { ...VALS_LATENCY_CHART.y, label: 'All-Pass' } },
    aliases,
    parts: legalResearchParts(benchmark),
    stats: { ...VALS_DETAILS_STATS, latency: { name: 'Latency', unit: 'seconds', better: 'lower' }, turns: { name: 'Turns per test', unit: 'count', better: 'lower' } },
    async fetch() {
      const html = await fetchText(url, { redirect: 'error' });
      // Parse each inline copy separately. A merged view could mask mixed editions.
      const props = [...html.matchAll(/props="\{&quot;benchmarkView&quot;[^"]*"/g)].map(m => m[0]);
      if (props.length !== 2 || props.some(p => p.includes('/_astro/')))
        throw new Error('Legal Research Bench: expected two inline charts');
      const charts = await Promise.all(props.map(p => valsView(p)));
      // Only the v1 aggregate file keys the two identically named practice rows by model ID.
      const path = version === '1' && legalAreaPath(html, charts[0]?.tasks?.overall);
      const aggregate = path ? await fetchJson(new URL(path, url).href, { redirect: 'error' }) : undefined;
      const shard = readJson<Shard>(dataPath('scores', 'rows', 'l.json'));
      const overrides = readJson<{ boards: Record<string, Record<string, string>> }>(dataPath('board-aliases.json'));
      const resolve = makeResolver({ ...overrides.boards[benchmark], ...aliases });
      return legalResearchRows(benchmark, tables(html), charts, shard, resolve, html, aggregate);
    },
  };
}

export default legalResearchBoard('legal-research-bench');
