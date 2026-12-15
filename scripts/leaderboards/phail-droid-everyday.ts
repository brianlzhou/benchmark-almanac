// PhAIL: DROID Everyday tasks (Positronic Robotics). phail.ai publishes per-benchmark pages with inline
// window.PHAIL_BENCHMARK configs and JSON chart feeds, plus ranked lists on the home page.
// phail.ts reads the Pick and Place home section through phailRows. The Human operator reference row is skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, fetchJson } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';

export const PHAIL_PAGE = 'https://phail.ai/';
export const PHAIL_TERMS = 'Server-rendered public page and JSON chart endpoints on phail.ai, whose robots.txt allows public access and publishes no separate terms.';

const cleanName = (s: string) => s.normalize('NFKC').replace(/π/g, 'pi').trim();

/** Scores from a PhAIL home page `<section class="bench" aria-labelledby="b-<id>">` ranked list. */
export async function phailRows(benchId: string, margin = false): Promise<LeaderboardRow[]> {
  const html = await fetchText(PHAIL_PAGE);
  const start = html.indexOf(`id="b-${benchId}"`);
  if (start < 0) throw new Error(`PhAIL section not found: ${benchId}`);
  const end = html.indexOf('</section>', start);
  const section = html.slice(start, end > start ? end : undefined);
  const rows: LeaderboardRow[] = [];
  for (const m of section.matchAll(/<li class="rank-row\b[\s\S]*?<\/li>/g)) {
    const li = m[0];
    if (/rank-row--ref/.test(li)) continue;
    const name = cleanName(text(li.match(/<span class="model-name">([\s\S]*?)<\/span>/)?.[1] ?? ''));
    const score = num(text(li.match(/<span class="score-value">([\s\S]*?)<\/span>/)?.[1] ?? ''));
    if (!name || score === undefined || /teleop|human/i.test(name)) continue;
    const pm = margin ? num(text(li.match(/<span class="score-range">([\s\S]*?)<\/span>/)?.[1] ?? '')) : undefined;
    rows.push({
      model: name,
      score,
      ...(pm && pm > 0 ? { metrics: { ciLow: Number((score - pm).toFixed(2)), ciHigh: Number((score + pm).toFixed(2)) } } : {}),
    });
  }
  if (!rows.length) throw new Error(`no PhAIL rows for ${benchId}`);
  return rows;
}

interface PhailConfig {
  chartsUrl: string;
  defaultTime: number;
  models: { name: string; label: string }[];
}
interface PhailChartModel {
  runs: number;
  leaderboard?: { value: number; low: number; high: number; margin: number } | null;
  success?: { value: number[]; low: number[]; high: number[]; margin?: number[] };
  speed: { value: number[]; low: number[]; high: number[] };
}

const board: Leaderboard = {
  benchmark: 'phail-droid-everyday',
  url: `${PHAIL_PAGE}benchmark/droid`,
  feed: `${PHAIL_PAGE}api/benchmark/droid/charts`,
  terms: PHAIL_TERMS,
  stats: { episodes: { name: 'Episodes', unit: 'count' } },
  aliases: {
    // the model page names the DROID run as GR00T N1.7 DROID
    'GR00T': 'gr00t-n1-7',
  },
  chart: {
    title: 'Reliability vs. speed at 240 seconds',
    x: { key: 'speed', label: 'Speed', unit: 'tasks/min', better: 'higher' },
    y: { key: 'score', label: 'Reliability', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(`${PHAIL_PAGE}benchmark/droid`);
    const config = JSON.parse(html.match(/window\.PHAIL_BENCHMARK = (\{[^\n]+\});/)?.[1] ?? 'null') as PhailConfig | null;
    if (!config) throw new Error('PhAIL benchmark config missing');
    const data = await fetchJson<{ windows: number[]; models: Record<string, PhailChartModel> }>(new URL(config.chartsUrl, PHAIL_PAGE).href);
    const at = data.windows.indexOf(config.defaultTime);
    if (at < 0) throw new Error('PhAIL default time missing');
    const rows: LeaderboardRow[] = [];
    for (const m of config.models) {
      const label = cleanName(m.label);
      if (/teleop|human/i.test(label) || /teleop|human/i.test(m.name)) continue;
      const d = data.models[m.name];
      const score = d?.leaderboard?.value ?? d?.success?.value?.[at];
      const rawLow = d?.leaderboard?.low ?? d?.success?.low?.[at];
      const rawHigh = d?.leaderboard?.high ?? d?.success?.high?.[at];
      if (!d || score === undefined || !Number.isFinite(score)) continue;
      const ciLow = rawLow !== undefined && Number.isFinite(rawLow) ? Number(rawLow.toFixed(2)) : undefined;
      const ciHigh = rawHigh !== undefined && Number.isFinite(rawHigh) ? Number(rawHigh.toFixed(2)) : undefined;
      rows.push({
        model: label,
        score,
        ...(ciLow !== undefined && ciHigh !== undefined && ciLow < ciHigh ? { low: ciLow, high: ciHigh } : {}),
        metrics: {
          ...(ciLow !== undefined && ciHigh !== undefined && ciLow < ciHigh ? { ciLow, ciHigh } : {}),
          speed: d.speed.value[at],
          speedLow: d.speed.low[at],
          speedHigh: d.speed.high[at],
          episodes: d.runs,
        },
      });
    }
    if (rows.length < 7) throw new Error('Incomplete PhAIL DROID rows');
    return rows;
  },
};
export default board;
