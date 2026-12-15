// Use OpenAI's stated averages. The language charts round scores and include other effort levels.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { nextFlight, jsonAt, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://openai.com/index/low-resource-programming-languages/';
interface Average { model: string; passRate: number }
interface Point {
  model_name: string; effort: string; language: string; displayLanguage: string;
  score: number; price_usd: number; output_tokens_recorded: number;
}
interface Plot<T> { title: string; data: { values: T[] } }
function percent(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid SQLite test pass rate');
  return Number((value * 100).toPrecision(12));
}
const board: Leaderboard = {
  benchmark: 'multilangbench-openai', url: feed, feed, static: 'paper',
  terms: 'OpenAI publishes the scores and per-language charts in its public MultiLangBench report.',
  headline: 'OpenAI’s average SQLite test pass rate across 20 languages. Costs are estimated API costs per sample.',
  async fetch() {
    const html = await fetchText(feed);
    const data = nextFlight(html);
    const plots = [...data.matchAll(/"vegaLiteSpec":(?=\{)/g)].map(m => m.index + m[0].length);
    const average = plots.find(i => data.slice(i - 250, i).includes('"linkId":"multilangbench-average-test-pass-rate"'));
    if (!average) throw new Error('Missing MultiLangBench average chart');
    const chart = jsonAt<Plot<Average>>(data, average);
    const languagePlots = plots.filter(i => data.slice(i, i + 180).includes('"title":"SQLite test pass rate — '));
    const price = text(html).replace(/‑/g, '-').match(/GPT-6 Luna offers a lower-cost option[^$]+average API cost of \$([\d.]+) per sample, compared with \$([\d.]+) for GPT-5\.6 Sol/);
    if (!price || chart.title !== 'Average test pass rate' || chart.data.values.length !== 8 || languagePlots.length !== 20) {
      throw new Error('MultiLangBench chart coverage changed');
    }
    const rows = new Map<string, LeaderboardRow>();
    for (const {model, passRate} of chart.data.values) {
      const id = model.toLowerCase().replaceAll(' ', '-');
      if (!id || rows.has(id)) throw new Error('Repeated MultiLangBench model');
      const cost = model === 'GPT-6 Luna' ? Number(price[1]) : model === 'GPT-5.6 Sol' ? Number(price[2]) : undefined;
      rows.set(id, { model, score: percent(passRate), cost });
    }
    board.parts = {};
    board.stats = {};
    for (const i of languagePlots) {
      const plot = jsonAt<Plot<Point>>(data, i);
      const points = plot.data.values.filter(p => p.effort === 'max');
      if (points.length !== 4) throw new Error('Unexpected maximum-effort series');
      for (const p of points) {
        const row = rows.get(p.model_name);
        const key = p.language;
        const name = p.displayLanguage;
        if (!row || !/^[a-z_]+$/.test(key) || plot.title !== 'SQLite test pass rate — ' + name ||
            !Number.isFinite(p.price_usd) || p.price_usd < 0 || !Number.isInteger(p.output_tokens_recorded) ||
            p.output_tokens_recorded < 0 || row.metrics?.[key] !== undefined) {
          throw new Error('Unmatched or invalid MultiLangBench result');
        }
        board.parts[key] = { name, group: 'Programming language' };
        board.stats[key + 'Cost'] = { name: name + ' API cost', unit: 'usd', better: 'lower' };
        board.stats[key + 'Tokens'] = { name: name + ' output tokens', unit: 'tokens' };
        row.setting = 'max';
        row.metrics ??= {};
        row.metrics[key] = percent(p.score);
        row.metrics[key + 'Cost'] = p.price_usd;
        row.metrics[key + 'Tokens'] = p.output_tokens_recorded;
      }
    }
    for (const r of rows.values()) {
      if (r.metrics && Object.keys(r.metrics).length !== 60) throw new Error('Incomplete language coverage');
    }
    return [...rows.values()];
  },
};
export default board;
