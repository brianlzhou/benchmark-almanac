// Vals Poker Agent (headline TrueSkill rating, not a percentage) on vals.ai, read through the helper in vals-index.ts.
import { bodyHooks } from '../lib/util.ts';
import { num, tables, text as htmlText } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { VALS_ALIASES, VALS_LATENCY_CHART, VALS_TERMS, valsPage, valsRows } from './vals-index.ts';

const SLUG = 'poker_agent';

const board: Leaderboard = {
  benchmark: 'vals-poker-agent',
  url: valsPage(SLUG),
  feed: `${valsPage(SLUG)} (server-rendered leaderboard table)`,
  terms: VALS_TERMS,
  aliases: VALS_ALIASES,
  stats: { latency: { name: 'Latency per decision', unit: 'seconds', better: 'lower',
    note: 'Duration / Test corresponds to the average seconds per decision in the published poker data.' } },
  chart: {
    ...VALS_LATENCY_CHART,
    title: 'TrueSkill rating against latency',
    note: 'The Vals scatter chart with its x axis switched from Cost to Latency: mean time per decision against TrueSkill rating, on a log scale.',
    x: { ...VALS_LATENCY_CHART.x, label: 'Latency (mean per decision)' },
    y: { key: 'score', label: 'TrueSkill rating', better: 'higher' },
  },
  async fetch() {
    // Reuse the server-rendered table from the shared reader, even without chart data.
    let html = '';
    const capture = (url: string, body: string) => { if (url === valsPage(SLUG)) html = body; };
    bodyHooks.push(capture);
    let rows: LeaderboardRow[];
    try {
      rows = await valsRows(SLUG, { score: 'TrueSkill Rating', cost: 'Cost / Hand' });
    } finally {
      const at = bodyHooks.indexOf(capture);
      if (at >= 0) bodyHooks.splice(at, 1);
    }
    const [table] = tables(html);
    const col = (label: string) => table[0].findIndex(c => c.text === label);
    const model = col('Model'), score = col('TrueSkill Rating'), duration = col('Duration / Test');
    if (Math.min(model, score, duration) < 0) throw new Error('Missing Vals columns');
    const seconds = new Map<string, number>();
    for (const r of table.slice(1)) {
      const href = r[model].html.match(/href="\/models\/([^"#]+)"/)?.[1];
      if (!href) continue;
      const key = JSON.stringify(['https://www.vals.ai/models/' + href, num(r[score].text)]);
      const text = r[duration].text;
      const m = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?$/);
      if (!text || !m) continue;
      if (seconds.has(key)) throw new Error('Ambiguous Vals duration');
      seconds.set(key, 3600 * Number(m[1] ?? 0) + 60 * Number(m[2] ?? 0) + Number(m[3] ?? 0));
    }
    // The activity charts serialize the same metric with a more specific unit.
    type Value<T> = [number, T];
    type Item = Value<{ performance: Value<{
      trueskill_rating: Value<number>;
      average_latency_per_decision_seconds: Value<number>;
    }> }>;
    const chart = html.match(/<astro-island\b[^>]*component-url="[^"]*\/PokerScatterGraph\.[^"]*"[^>]*props="([^"]+)"/);
    const data = chart ? (JSON.parse(htmlText(chart[1])) as { data: Value<Record<string, Item>> }).data[1] : {};
    for (const row of rows) {
      const printed = seconds.get(JSON.stringify([row.link, row.score]));
      const key = row.link?.split('/models/')[1]?.replace('_', '/');
      const perf = key && data[key]?.[1]?.performance[1];
      if (!perf) continue;
      const value = perf.average_latency_per_decision_seconds[1];
      if (!Number.isFinite(value) || Math.abs(perf.trueskill_rating[1] - row.score) > 0.00501 ||
        (printed !== undefined && Math.abs(printed - value) > 0.5)) throw new Error('Inconsistent Vals Poker duration');
      (row.metrics ??= {}).latency ??= value;
    }
    return rows;
  },
};
export default board;
