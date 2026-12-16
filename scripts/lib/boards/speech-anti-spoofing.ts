import type { BoardPart, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables } from '../html.ts';
import { bodyHooks, fetchText } from '../util.ts';

const feed = 'https://speechantispoofingbenchmarks-speechantispoofingarena.hf.space/';
const tiers = ['Gold', 'Silver', 'Bronze', 'Unpublished'];
const spoofOnly = new Set(['LRLspoof', 'EmoSpoofTTS']);

function check(ok: unknown, context: string): asserts ok {
  if (!ok) throw new Error('Unexpected Speech Anti-Spoofing Arena ' + context);
}

function percent(value: string) {
  check(/^\d+(?:\.\d+)?$/.test(value) && Number(value) <= 100, 'percentage');
  return Number(value);
}

function size(value: string) {
  if (!value) return undefined;
  const match = /^(\d+(?:\.\d+)?)([KMB])$/.exec(value);
  check(match && Number(match[1]) > 0, 'model size');
  return Number(match[1]) / (match[2] === 'K' ? 1e6 : match[2] === 'M' ? 1e3 : 1);
}

interface Entry {
  rank: number;
  tier: string;
  badge: string;
  size: string;
  mean: number;
  values: string[];
}

// Both views sort independently. The unpublished tier restarts its ranks at 1.
function view(fragment: string, datasets: number, systems: number) {
  const sections = fragment.split(/<h2>([^<]*)<\/h2>/);
  check(sections.length === 9, 'tier count');
  const rows = new Map<string, Entry>();
  let names: string[] = [];
  for (const [i, tier] of tiers.entries()) {
    check(sections[2 * i + 1].includes(tier), 'tier order');
    const section = sections[2 * i + 2];
    const found = tables(section);
    if (!found.length && section.includes('No systems in this tier yet.')) continue;
    check(found.length === 1 && found[0].length > 1, 'table');
    const [head, ...body] = found[0];
    check(head.length === datasets + 5 && head.slice(0, 4).map(c => c.text).join('|') === 'Rank|System|Size|Mean' &&
      head.at(-1)?.text === 'Links', 'columns');
    const labels = head.slice(4, -1).map(c => c.text);
    check(labels.every(s => /^(?:🏁 )?[\w.-]+$/.test(s)) && new Set(labels.map(s => s.replace(/^🏁 /, ''))).size === datasets, 'dataset names');
    if (names.length) check(labels.join('|') === names.join('|'), 'dataset order');
    names = labels;
    for (const cells of body) {
      check(cells.length === head.length, 'row width');
      const [rank, system, params, mean] = cells;
      const name = /^(.+) ([★✔])$/.exec(system.text);
      check(name && !rows.has(name[1]) && /^[1-9]\d*$/.test(rank.text), 'system or rank');
      const values = cells.slice(4, -1).map(c => c.text);
      for (const value of values) if (value && value !== 'n/a*') percent(value);
      rows.set(name[1], { rank: Number(rank.text), tier, badge: name[2], size: params.text, mean: percent(mean.text), values });
    }
  }
  check(rows.size === systems, 'system count');
  for (const unpublished of [false, true]) {
    const group = [...rows.values()].filter(r => (r.tier === 'Unpublished') === unpublished).sort((a, b) => a.rank - b.rank);
    check(group.every((r, i) => r.rank === i + 1 && (!i || r.mean >= group[i - 1].mean)), 'rank sequence');
  }
  return { names, rows };
}

export const speechSource = {
  url: 'https://huggingface.co/spaces/SpeechAntiSpoofingBenchmarks/SpeechAntiSpoofingArena',
  feed,
  terms: 'The public Arena overview provides both result tables without sign-in. The reader requests only that page.',
};

export function readSpeechOverview(html: string) {
  const totals = html.match(/(\d+) systems · (\d+) datasets · Last refreshed/);
  const overview = html.match(/<section id="overview">([\s\S]*?)<\/section>/)?.[1];
  check(totals && Number(totals[1]) >= 2 && Number(totals[2]) >= 2 && overview, 'overview');
  check(overview.includes('value="aggregated" checked') && overview.includes('missing datasets = 50% EER') &&
    overview.includes('excluded from Mean &amp; coverage') && overview.includes('ranked within this tier'), 'scoring rules');
  const views = overview.split(/<div class="view" data-view="([^"]+)"[^>]*>/);
  check(views.length === 5 && views[1] === 'aggregated' && views[3] === 'pooled', 'views');
  const aggregate = view(views[2], Number(totals[2]), Number(totals[1]));
  const pooled = view(views[4].split('<h2>🔎 System details</h2>')[0], Number(totals[2]), Number(totals[1]));
  check(aggregate.names.join('|') === pooled.names.join('|'), 'view columns');
  const parts: Record<string, BoardPart> = {};
  const keys = aggregate.names.map(name => {
    if (name.startsWith('🏁 ')) return null;
    const key = 'ds_' + name.replace(/[^\w]/g, '_');
    check(!parts[key], 'dataset key');
    parts[key] = { name, group: 'Active datasets', unit: '%', better: 'lower',
      note: spoofOnly.has(name) ? 'Percentage of synthetic speech accepted as genuine at the DeepVoice threshold.' : 'Error rate reported for this dataset.' };
    return key;
  });
  const result: LeaderboardRow[] = [];
  for (const [model, a] of aggregate.rows) {
    const p = pooled.rows.get(model);
    check(p && p.tier === a.tier && p.badge === a.badge && p.size === a.size &&
      p.values.join('|') === a.values.join('|'), 'inconsistent views');
    if (a.tier === 'Unpublished' || model === 'random-baseline') continue;
    const metrics: Record<string, number> = { rank: a.rank, pooledRank: p.rank, pooled: p.mean };
    for (const [i, key] of keys.entries()) {
      const cell = a.values[i];
      // Training overlaps can carry a number in a tooltip. Only visible comparable scores count.
      if (key && cell && cell !== 'n/a*') metrics[key] = percent(cell);
    }
    check(Object.keys(metrics).length > 3, 'empty result');
    const params = size(a.size);
    if (params !== undefined) metrics.params = params;
    result.push({ model, score: a.mean, preserveScorePrecision: true, setting: a.tier + (a.badge === '★' ? ' · inference verified' : ' · scoring verified'),
      verified: true, params, metrics });
  }
  check(result.length, 'empty published ranking');
  return { rows: result, parts };
}

// During a single sync, reuse the overview and show its headers to the field watch for each reader.
let current: { started: number; page: Promise<string> } | undefined;
export async function speechOverview() {
  if (!current || Date.now() - current.started > 120_000) {
    current = { started: Date.now(), page: fetchText(feed) };
    return readSpeechOverview(await current.page);
  }
  const html = await current.page;
  for (const hook of bodyHooks) hook(feed, html);
  return readSpeechOverview(html);
}

export async function datasetResults(name: 'LRLspoof' | 'EchoOfDysarthria') {
  const { rows, parts } = await speechOverview();
  const key = 'ds_' + name;
  check(parts[key]?.name === name, name + ' dataset');
  const results: LeaderboardRow[] = [];
  for (const { model, params, metrics } of rows) {
    const score = metrics?.[key];
    if (score !== undefined) results.push({ model, params, score, preserveScorePrecision: true, setting: 'Arena · published detectors' });
  }
  check(results.length, name + ' results');
  return results;
}
