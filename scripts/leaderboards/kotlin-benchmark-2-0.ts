// The current JetBrains board renders All tasks server-side. Its edition module holds both other tabs.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral, tables, text } from '../lib/html.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://kotlinlang.org/benchmark/';
const methods = 'https://kotlinlang.org/benchmark/methodology/';
type Measures = { resolutionRate: number; cost: number; tokens: number; latency: number; steps: number };
type Entry = { setup: string; all: Measures; open: Measures; closed: Measures };
const stats: Record<string, BoardStat> = {};
for (const [key, title] of [['', 'All tasks'], ['open_', 'Open source'], ['closed_', 'Closed source']]) {
  if (key) stats[key + 'cost'] = { name: title + ' cost per task', unit: 'usd', better: 'lower' };
  stats[key + 'tokens'] = { name: title + ' tokens per task', unit: 'millions', better: 'lower' };
  stats[key + 'latency'] = { name: title + ' latency per task', unit: 'minutes', better: 'lower' };
  stats[key + 'steps'] = { name: title + ' steps per task', unit: 'count', better: 'lower' };
}
function setup(label: string) {
  if (label === 'Junie hard (Opus 5.5 + GPT 6 Luna, eco)') {
    return { model: 'Claude Opus 5.5', models: ['Claude Opus 5.5', 'GPT 6 Luna'], harness: 'Junie hard', setting: 'eco' };
  }
  const m = /^(Claude Code|Codex|Antigravity CLI|OpenCode) \+ ([^+]+) (high|max|xhigh)$/.exec(label);
  if (!m) throw new Error('Unknown Kotlin setup ' + label);
  const model = m[1] === 'Claude Code' && /^(Opus|Sonnet|Fable|Haiku) /.test(m[2]) ? 'Claude ' + m[2] : m[2];
  return { model: guardFrontierSnapshot(model), harness: m[1], setting: m[3] };
}
const board: Leaderboard = {
  benchmark: 'kotlin-benchmark-2-0', url: feed, feed, harnesses: 'system',
  terms: 'JetBrains publishes its benchmark results and methodology on the public Kotlin site.',
  headline: 'Resolution rate across all 100 tasks in Kotlin Benchmark 2.0. Each setup runs three times with a 30-minute limit per task.',
  parts: { open: { name: 'Open source', note: '70 tasks.' }, closed: { name: 'Closed source', note: '30 tasks.' } },
  stats,
  async fetch() {
    const html = await fetchText(feed);
    const data = tables(html).filter(t => t[0]?.[0]?.text === 'Setup (Agent + LLM)');
    const asset = html.match(/<script\b[^>]*\bsrc="(\/_next\/static\/chunks\/2888-[a-f0-9]+\.js)"/)?.[1];
    if (!asset || data.length !== 1 || !text(html).includes('All tasks (100)') ||
        !text(html).includes('Open-source tasks (70)') || !text(html).includes('Closed-source tasks (30)'))
      throw new Error('Check Kotlin Benchmark 2.0 tabs');
    const source = await fetchText(new URL(asset, feed).href);
    const marker = 'methodology:2,tasks:{all:100,open:70,closed:30},rows:';
    const start = source.indexOf(marker);
    if (start < 0 || start !== source.lastIndexOf(marker)) throw new Error('Kotlin edition missing or ambiguous');
    // The JS minifier writes e.g. cost:.84. Normalize numeric syntax, leaving all string values alone.
    const entries = jsLiteral<Entry[]>(source.slice(start + marker.length).replace(/:\.(\d+)/g, ':0.$1'), 0);
    const protocol = text(await fetchText(methods));
    if (!protocol.includes('Each evaluation is repeated three times') || !protocol.includes('30 minutes') ||
        entries.length + 1 !== data[0].length) throw new Error('Kotlin protocol or roster changed');
    const rows = data[0].slice(1).map(cells => {
      const label = cells[0].html.match(/data-testid="bench-setup">([^<]+)<\/span>/)?.[1];
      const [row, duplicate] = entries.filter(e => e.setup === label);
      if (!row || duplicate || cells.length !== 6) throw new Error('Kotlin configuration mismatch');
      const displayed = [row.all.resolutionRate, row.all.cost, row.all.tokens, row.all.latency, row.all.steps];
      if (displayed.some((v, i) => !/^\d+(?:\.\d+)?$/.test(cells[i+1].text) || v !== Number(cells[i+1].text)))
        throw new Error('Kotlin headline table disagrees with release data');
      const metrics: Record<string, number> = {};
      for (const k of ['all', 'open', 'closed'] as const) {
        const split = row[k];
        if (![split.resolutionRate, split.cost, split.tokens, split.latency, split.steps].every(v => Number.isFinite(v) && v >= 0) ||
            split.resolutionRate > 100) throw new Error('Invalid Kotlin split');
        const prefix = k === 'all' ? '' : k + '_';
        if (prefix) {
          metrics[k] = split.resolutionRate;
          metrics[prefix + 'cost'] = split.cost;
        }
        for (const name of ['tokens', 'latency', 'steps'] as const) metrics[prefix + name] = split[name];
      }
      return { ...setup(row.setup), trials: 3, score: row.all.resolutionRate, cost: row.all.cost, metrics };
    });
    return checkedRows(rows, 13, 'Kotlin Benchmark 2.0');
  },
};
export default board;
