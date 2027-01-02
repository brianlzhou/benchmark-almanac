// DeployBench by Mu Robotics (robots on factory tasks; not xAI's DeployBench, which sets up research code).
// The homepage is static HTML: a bar chart with each model's overall completion, a table of completion by task, a chart
// of API cost per simulated hour, and a JSON block with every episode. Completion on one task is the accepted units over
// the ordered units, averaged over three starting scenes. The overall score gives the five tasks equal weight.
// The importer reads the chart and checks it against the episodes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const URL = 'https://robotdeploybench.org/';
const PARTS: Record<string, string> = {
  'Artichoke loading': 'artichokeLoading', 'Box packing': 'boxPacking', 'Screw sorting': 'screwSorting', 'Camshaft tending': 'camshaftTending', 'Box folding': 'boxFolding',
};
type Trial = { model: string; task: string; seed: number; useful: number; target: number };

/** Overall completion by model slug, computed from the episodes. */
export function fromTrials(trials: Trial[]): Map<string, number> {
  const tasks = new Map<string, Map<string, number[]>>();
  for (const t of trials) {
    const m = tasks.get(t.model) ?? new Map<string, number[]>();
    m.set(t.task, [...(m.get(t.task) ?? []), (100 * t.useful) / t.target]);
    tasks.set(t.model, m);
  }
  const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
  return new Map([...tasks].map(([model, m]) => [model, mean([...m.values()].map(mean))]));
}

export function parse(html: string): LeaderboardRow[] {
  const byTask = tables(html).find((t) => t[0]?.[0]?.text === 'Model' && t[0].some((c) => c.text === 'Box packing'));
  const level = (s: string) => Number(s.match(/--level:\s*([\d.]+)%/)?.[1] ?? NaN);
  const slugs = new Map([...(html.match(/<select id="model"[\s\S]*?<\/select>/)?.[0] ?? '').matchAll(/<option value="([^"]+)">([^<]+)</g)].map((m) => [text(m[2]), m[1]]));
  const trials = JSON.parse(html.match(/<script type="application\/json" id="trials">([\s\S]*?)<\/script>/)?.[1] ?? '[]') as Trial[];
  const computed = fromTrials(trials);
  const costs = new Map([...html.matchAll(/<li[^>]*><strong>([^<]+)<\/strong><div class="yam-lane"><i><\/i><span[^>]*><b[^>]*>US\$([\d.]+)<\/b>/g)].map((m) => [text(m[1]), Number(m[2])]));
  // four robot policies are community versions, fine-tuned for the arms in the test
  const tuned = text(html).match(/For (.{5,120}?) we used community versions fine-tuned/)?.[1] ?? '';
  const rows: LeaderboardRow[] = [];
  for (const m of html.matchAll(/<div class="yam-col" style="([^"]*)">([\s\S]*?)<strong>([^<]+)<\/strong>/g)) {
    const model = text(m[3]);
    const score = level(m[1]);
    const cells = byTask?.find((r) => r[0]?.text === model);
    const check = computed.get(slugs.get(model) ?? '');
    if (!Number.isFinite(score) || !cells || check == null || Math.abs(check - score) > 0.01) throw new Error(`DeployBench: the chart and the episodes differ for ${model}`);
    const metrics: Record<string, number> = {};
    byTask![0].forEach((head, i) => {
      if (PARTS[head.text]) metrics[PARTS[head.text]] = level(cells[i].attrs.style ?? '');
    });
    const cost = costs.get(model);
    if (cost != null) metrics.costPerSimulatedHour = cost;
    rows.push({ model, score, setting: tuned.includes(model) ? 'community fine-tune for YAM arms' : undefined, trials: trials.filter((t) => t.model === slugs.get(model)).length, metrics });
  }
  if (rows.length < 12) throw new Error(`DeployBench: expected at least 12 models, found ${rows.length}`);
  return rows;
}

const board: Leaderboard = {
  benchmark: 'deploybench-factory',
  url: URL,
  feed: URL,
  terms: 'Public static page; robots.txt allows every reader, and the code and results in the repository are MIT licensed.',
  parts: Object.fromEntries(Object.entries(PARTS).map(([name, key]) => [key, name])),
  stats: { costPerSimulatedHour: { name: 'API cost per simulated hour', unit: 'usd', better: 'lower' } },
  async fetch() {
    return parse(await fetchText(URL));
  },
};
export default board;
