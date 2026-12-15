// Greptile's comparison measures whether a review tool found the original bug in each
// of 50 pull requests. The Overall Performance chart gives the catch rate and the
// severity chart gives catch rates for four groups.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
const feed = 'https://www.greptile.com/benchmarks';
const board: Leaderboard = {
  benchmark: 'greptile-code-review-benchmark', url: feed, feed,
  terms: 'Greptile publishes this comparison under https://www.greptile.com/terms-of-service.',
  parts: { Critical: 'Critical', High: 'High', Medium: 'Medium', Low: 'Low' },
  async fetch() {
    const page = text(await fetchText(feed));
    const overall = page.split('Overall Performance ')[1]?.split(' CRITICAL')[0];
    const severity = page.split('Bug Detection by Severity Level ')[1]?.split(' Methodology')[0];
    if (!overall || !severity) throw new Error('Missing catch rate charts');
    // The page renders bar values first (after the y-axis ticks 100% 75% 50% 25% 0%) followed by tool labels,
    // or interleaved value+label pairs in older snapshots.
    const axisEnd = overall.indexOf(' 0% ');
    const body = axisEnd >= 0 ? overall.slice(axisEnd + 4).trim() : overall.trim();
    const paired = [...overall.matchAll(/(\d+(?:\.\d+)?)%\s+([A-Za-z][\w.-]*)/g)];
    let rows: { model: string; score: number; metrics: Record<string, number> }[];
    if (paired.length >= 5) {
      rows = paired.map(m => ({ model: m[2], score: Number(m[1]), metrics: {} }));
    } else {
      const tokens = body.split(/\s+/);
      const splitAt = tokens.findIndex(t => !/^\d+(?:\.\d+)?%$/.test(t));
      const pcts = splitAt > 0 ? tokens.slice(0, splitAt) : [];
      const names = splitAt > 0 ? tokens.slice(splitAt) : [];
      if (pcts.length < 5 || pcts.length !== names.length) throw new Error('Overall chart format changed');
      rows = names.map((model, i) => ({ model, score: parseFloat(pcts[i]), metrics: {} }));
    }
    const legend = rows.map(row => row.model).join(' ');
    if (!severity.endsWith(legend)) throw new Error('Severity chart legend changed');
    const sevKeys = ['Critical', 'High', 'Medium', 'Low'] as const;
    const sevAxisEnd = severity.indexOf(' 0% ');
    const sevBody = sevAxisEnd >= 0 ? severity.slice(sevAxisEnd + 4).trim() : severity.trim();
    const groupedSuffix = `${sevKeys.join(' ')} ${legend}`;
    if (sevBody.endsWith(groupedSuffix)) {
      const vals = sevBody.slice(0, -groupedSuffix.length).trim().split(/\s+/);
      if (vals.length !== sevKeys.length * rows.length || vals.some(v => !/^\d+(?:\.\d+)?%$/.test(v))) {
        throw new Error('Invalid severity chart');
      }
      sevKeys.forEach((key, k) => {
        rows.forEach((row, i) => { row.metrics[key] = parseFloat(vals[k * rows.length + i]); });
      });
    } else {
      let remaining = severity;
      for (const key of sevKeys) {
        const end = remaining.indexOf(' ' + key + ' ');
        if (end < 0) throw new Error('Missing severity group ' + key);
        const values = remaining.slice(0, end).trim().split(/\s+/);
        if (values.length !== rows.length || values.some(v => !/^\d+(?:\.\d+)?%$/.test(v))) throw new Error('Invalid severity chart');
        rows.forEach((row, i) => { row.metrics[key] = parseFloat(values[i]); });
        remaining = remaining.slice(end + key.length + 2);
      }
    }
    return checked(rows, 5);
  },
};
export default board;
