// yt-bench evaluates forward-only forecasting of YouTube video outperformance before upload across 243 videos.
// Use the same 7-day packaging baseline as the former table on hitfactorapp.com/benchmark.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://hitfactorapp.com/benchmark';

// The page renders the five leaders. The linked text asset contains every entrant.
// Match day 7 with the title and thumbnail. The other two tiers use different inputs.
const labels: Record<string, string> = {
  specialized_system: 'Specialized', context_llm: 'Context LLM', zero_shot_llm: 'Zero-Shot',
};

function parseRanking(page: string, asset: string): LeaderboardRow[] {
  const view = text(page);
  if (!page.includes('data-testid="track1-section" data-horizon="7" data-tier="T2_PACKAGE"') ||
      !view.includes('243 videos · 34 channels · 2026-W47')) throw new Error('yt-bench comparison changed');
  const total = Number(view.match(/\bShow all (\d+) results\b/)?.[1]);
  const panels = [...page.matchAll(/<button\b[^>]*data-testid="pareto-point-([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
  if (panels.length !== 5 || !(total >= 21)) throw new Error('yt-bench result count changed');

  // Treat the asset as text only. Follow the public cohort to its named array.
  const cohorts = [...asset.matchAll(/T2_PACKAGE:\{horizon:7,tier:`T2_PACKAGE`,dataStatus:`baseline_preview`,cohortId:`2026-W47`,evaluatedChannels:34,evaluatedVideos:243,summary:`[^`]*`,entrants:(\w+)\}/g)];
  const bindings = [...asset.matchAll(/\b(\w+)=\w+\(`T2_PACKAGE`,(\w+)\)/g)];
  if (cohorts.length !== 1 || bindings.length !== 1 || bindings[0][1] !== cohorts[0][1]) throw new Error('yt-bench cohort changed');
  const start = bindings[0][2] + '=[{entrantId:';
  const blocks = asset.split(',' + start);
  if (blocks.length !== 2) throw new Error('yt-bench table missing or ambiguous');
  const limit = blocks[1].indexOf('}],');
  if (limit < 0) throw new Error('yt-bench table truncated');
  const records = ('{entrantId:' + blocks[1].slice(0, limit + 1)).split('{entrantId:').slice(1);
  if (records.length !== total) throw new Error('yt-bench result count mismatch');
  const seen = new Set<string>();
  const pct = (x: number) => Number((x * 100).toFixed(6));
  const rows = records.map((record, index) => {
    const name = /^`([^`]+)`,displayName:`([^`]+)`,modelFamily:`[^`]+`,entrantTier:`(\w+)`,/.exec(record);
    if (!name || seen.has(name[1]) || !Object.hasOwn(labels, name[3])) throw new Error('yt-bench entrant changed');
    seen.add(name[1]);
    const model = name[2].replace(/ \(Context\)$/, '');
    const setting = labels[name[3]];
    const data = record.slice(name[0].length).split(',notes:')[0];
    const columns = /^significantChannels:(\d+),tauBAccuracy:([\d.]+),tauBCi95:\[([\d.]+),([\d.]+)\],tiesHalfAccuracy:([\d.]+),topQuintile3xRate:([\d.]+),topQuintile5xRate:([\d.]+),topQuintileFlopRate:([\d.]+),costUsd:(null|[\d.e-]+),latencyMs:(\d+)$/.exec(data);
    if (!columns || !record.includes(',notes:')) throw new Error('yt-bench fields changed');
    const [significant, score, low, high, ties, three, five, flop] = columns.slice(1, 9).map(Number);
    const cost = columns[9] === 'null' ? undefined : Number(columns[9]);
    const latency = Number(columns[10]) / 1000;
    if (![score, low, high, ties, three, five, flop].every(x => x >= 0 && x <= 1) ||
        low > score || score > high || five > three || significant > 34 || !Number.isFinite(latency) || latency <= 0 ||
        (cost !== undefined && (!Number.isFinite(cost) || cost < 0))) throw new Error('Invalid yt-bench value');
    if (index < panels.length) {
      const visible = text(panels[index][2]);
      const display = (v: number) => (v * 100).toFixed(1) + '%';
      const interval = display(score) + ' 95% confidence interval [' + display(low) + ', ' + display(high) + ']';
      if (panels[index][1] !== name[1] || !visible.startsWith(model + ' ') || !visible.endsWith(interval)) {
        throw new Error('yt-bench preview mismatch');
      }
    }
    return { model, setting, score: pct(score), low: pct(low), high: pct(high), ...(cost === undefined ? {} : { cost }),
      metrics: { ties05: pct(ties), hit3x: pct(three), hit5x: pct(five), flops: pct(flop), latency, significant } };
  });
  return checked(rows, total);
}

const board: Leaderboard = {
  benchmark: 'yt-bench',
  url: URL,
  feed: URL,
  terms: 'Hitfactor publishes yt-bench under the MIT License and robots.txt allows /benchmark.',
  costPer: 'task',
  headline: 'Day 7 accuracy for title and thumbnail predictions on 243 videos from 34 channels in cohort 2026-W47. Cost and latency are per video.',
  exactMetrics: ['latency'],
  stats: {
    significant: { name: 'Significant channels out of 34', unit: 'count' },
    ties05: { name: 'Ties-0.5 accuracy', unit: '%', better: 'higher' },
    hit3x: { name: '3x breakout hit rate', unit: '%', better: 'higher' },
    hit5x: { name: '5x breakout hit rate', unit: '%', better: 'higher' },
    flops: { name: 'Flop rate', unit: '%', better: 'lower' },
    latency: { name: 'Latency', unit: 'seconds', better: 'lower' },
  },
  chart: {
    title: 'Accuracy versus latency',
    x: { key: 'latency', label: 'Latency', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const page = await fetchText(URL);
    const links = [...page.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*href="(\/assets\/BenchmarkLeaderboard-[a-zA-Z0-9_-]+\.js)"[^>]*>/g)];
    if (links.length !== 1) throw new Error('Missing or ambiguous yt-bench leaderboard asset');
    return parseRanking(page, await fetchText('https://hitfactorapp.com' + links[0][1]));
  },
};
export default board;
