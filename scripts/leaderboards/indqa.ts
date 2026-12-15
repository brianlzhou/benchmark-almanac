// OpenAI's IndQA article reports a headline success rate and its bounds for nine configurations.
// The two breakdown charts show three of these configurations, using the shorter name
// "Gemini 2.5 Pro" for the single Pro run. Keep the 11 plotted languages exactly as supplied.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight } from '../lib/html.ts';
import { chartTitle, chartValues, OPENAI_TERMS, type VegaSpec } from '../lib/boards/openai.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://openai.com/index/introducing-indqa/';
function percent(x: unknown) {
  if (typeof x !== 'number' || !(x >= 0 && x <= 1)) throw new Error('Invalid IndQA rate');
  return Number((x * 100).toPrecision(15));
}

const board: Leaderboard = {
  benchmark: 'indqa', url, feed: url, terms: OPENAI_TERMS,
  async fetch() {
    const flight = nextFlight(await fetchText(url));
    const specs = [...flight.matchAll(/"vegaLiteSpec":/g)].map(m => jsonAt<VegaSpec>(flight, m.index! + m[0].length));
    function values(title: string) {
      if (specs.filter(s => chartTitle(s) === title).length !== 1) throw new Error(`Missing or duplicate chart: ${title}`);
      return chartValues(specs, title);
    }
    const rows = new Map<string, LeaderboardRow>();
    for (const item of values('IndQA')) {
      const name = item.model;
      if (typeof name !== 'string' || rows.has(name)) throw new Error('Duplicate or invalid IndQA label');
      const setting = name.match(/ (Thinking High|No Thinking|Thinking|High)$/)?.[1];
      const model = guardW4Snapshot((setting ? name.slice(0, -setting.length - 1) : name).replace(/^OpenAI /, ''));
      const score = percent(item.score), low = percent(item.lower), high = percent(item.upper);
      if (low > score || score > high) throw new Error('Invalid IndQA bounds');
      rows.set(name, { model, setting, score, low, high });
    }
    const parts: NonNullable<Leaderboard['parts']> = {};
    const stats: NonNullable<Leaderboard['stats']> = {};
    for (const [group, field, min] of [['Language', 'language', 11], ['Domain', 'category', 10]] as const) {
      const labels = new Set<string>();
      const counts = new Map<string, number>();
      for (const item of values(`IndQA score by ${group.toLowerCase()}`)) {
        const label = item[field];
        if (typeof label !== 'string' || !label || typeof item.model !== 'string') throw new Error('Invalid IndQA breakdown');
        let name = item.model;
        if (name === 'Gemini 2.5 Pro') {
          if ([...rows.keys()].filter(k => k.startsWith('Gemini 2.5 Pro')).length !== 1) throw new Error('Ambiguous Pro run');
          name += ' Thinking';
        }
        const row = rows.get(name);
        if (!row) throw new Error(`Unmatched IndQA breakdown: ${name}`);
        const key = `${group}: ${label}`;
        const metrics = row.metrics ??= {};
        if (key in metrics) throw new Error(`Duplicate IndQA result for ${name}, ${label}`);
        labels.add(label);
        counts.set(name, (counts.get(name) ?? 0) + 1);
        parts[key] = { name: label, group };
        stats[key + ' stderr'] = { name: `${label} standard error`, unit: '%' };
        metrics[key] = percent(item.success_rate);
        metrics[key + ' stderr'] = percent(item.stderr);
      }
      if (labels.size < min || counts.size < 3 || [...counts.values()].some(c => c !== labels.size)) {
        throw new Error(`Incomplete IndQA ${group} results`);
      }
    }
    board.parts = parts;
    board.stats = stats;
    return checked([...rows.values()], 9);
  },
};

export default board;
