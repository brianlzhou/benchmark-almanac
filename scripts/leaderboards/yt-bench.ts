// Hitfactor publishes three input tiers under the same cohort ID. Only the
// title and thumbnail tier belongs in the main ranking.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://hitfactorapp.com/benchmark';
const tiers = {
  T1_TITLE: 'Title',
  T2_PACKAGE: 'Title and thumbnail',
  T3_HOOK: 'Title, thumbnail and opening transcript',
};
type Tier = keyof typeof tiers;
const models: Record<string, string> = {
  'anthropic/claude-fable-5.2': 'Claude Fable 5.2',
  'anthropic/claude-opus-5.5': 'Claude Opus 5.5',
  'google/gemini-4-neon': 'Gemini 4 Neon',
  'moonshotai/kimi-k3': 'Kimi K3',
  'openai/gpt-6-astra': 'GPT-6 Astra',
  'openai/gpt-6.2-sol': 'GPT-6.2 Sol',
  'qwen/qwen3-vl-30b': 'Qwen3-VL 30B',
  'qwen/qwen3.8-max': 'Qwen 3.8 Max',
  'xai/grok-4.7': 'Grok 4.7',
  'z-ai/glm-5.3-flash': 'GLM-5.3 Flash',
};

// The publisher reused 2026-W47 when it changed 243 videos to 235.
// Check the channel mix as well as the totals before replacing any result.
const videos = new Map<string, number>([
  ['@microsoftazure', 8], ['@techwithtim', 8], ['@samwitteveenai', 8],
  ['@github', 8], ['@nvidiadeveloper', 5], ['@langchain', 8],
  ['@servicenowcommunity', 8], ['@microsoftlearn', 8], ['@sanity_io', 4],
  ['@googlecloudtech', 8], ['@salesforceadmins', 8], ['@vercelhq', 6],
  ['@colemedin', 8], ['@krishnaik06', 6], ['@datadoghq', 7],
  ['@letsgetrusty', 8], ['@awsdevelopers', 4], ['@claude', 7],
  ['@sap', 8], ['@netninja', 5], ['@openai', 8],
  ['@stripedev', 8], ['@amazonwebservices', 5], ['@bytegrad', 8],
  ['@matlab', 7], ['@confluent', 5], ['@chromedevs', 8],
  ['@abhishekveeramalla', 7], ['@convex-dev', 8], ['@microsoftdeveloper', 8],
  ['@cncf', 8], ['@flutterdev', 8], ['@learnlinuxtv', 7],
]);
const percent = (v: number) => Number((100 * v).toFixed(6));
type Channel = { handle: string; n: number };
type Entry = { id: string; row: LeaderboardRow; preview: string; audit: (number | null)[][] };

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review yt-bench ' + field);
}

function channelsIn(asset: string): Channel[] {
  // Resolve the index used for each audit tuple. Never import or execute the asset.
  const links = [...asset.matchAll(/channelAudit:(\w+)\.map\(\(e,n\)=>\{let\[r,i,a,o,s,c,l\]=t\.audit\[n\];return\{channelId:e\[0\],channelName:e\[1\],handle:e\[2\],n:e\[3\],tauBAccuracy:r,tiesHalfAccuracy:i,spearmanRho:a,permP:o,significant:s,commitSha:null,costUsd:c,latencyMs:l,status:`verified_baseline`/g)];
  check(links.length === 1, 'channel fields');
  const defs = [...asset.matchAll(/\b(\w+)=\[\[(`UC[^;]+?)\]\];function/g)].filter(m => m[1] === links[0][1]);
  check(defs.length === 1, 'channel list');
  const ids = new Set<string>();
  const channels = defs[0][2].split('],[').map(item => {
    const hit = /^`(UC[\w-]+)`,`[^`]+`,`(@[\w.-]+)`,(\d+)$/.exec(item);
    check(hit && !ids.has(hit[1]) && videos.get(hit[2]) === Number(hit[3]), 'channel');
    ids.add(hit[1]);
    return { handle: hit[2], n: Number(hit[3]) };
  });
  check(new Set(channels.map(c => c.handle)).size === videos.size && channels.length === 33 &&
    channels.reduce((sum, c) => sum + c.n, 0) === 235, 'channel mix');
  return channels;
}

function auditIn(encoded: string, score: number, significant: number, baseline: boolean) {
  const audit = encoded.split('],[').map(line => {
    const cells = line.split(',');
    check(cells.length === 7 && /^![01]$/.test(cells[4]) && cells.every(x => x.length > 0), 'channel row');
    const [accuracy, ties, rho, p] = cells.slice(0, 4).map(Number);
    const marked = cells[4] === '!0';
    const cost = cells[5] === 'null' ? null : Number(cells[5]);
    const ms = Number(cells[6]);
    check([accuracy, ties, p].every(n => n >= 0 && n <= 1) && rho >= -1 && rho <= 1 &&
      marked === (p < 0.05) && Number.isSafeInteger(ms) && ms > 0 &&
      (baseline ? cost === null : cost !== null && Number.isFinite(cost) && cost >= 0), 'channel values');
    return [percent(accuracy), percent(ties), rho, p, Number(marked), cost, ms];
  });
  // The publisher rounds each channel rate and the equally weighted result to four places.
  check(audit.length === 33 && audit.filter(a => a[4]).length === significant &&
    Math.abs(audit.reduce((sum, a) => sum + a[0]!, 0) / audit.length - percent(score)) <= 0.010001, 'channel summary');
  return audit;
}

function tierIn(asset: string, tier: Tier): Entry[] {
  const cohorts = [...asset.matchAll(/\b(T\d_\w+):\{horizon:7,tier:`([^`]+)`,dataStatus:`baseline_preview`,cohortId:`2026-W47`,evaluatedChannels:33,evaluatedVideos:235,summary:`[^`]+`,entrants:(\w+)\}/g)].filter(m => m[1] === tier);
  const bindings = [...asset.matchAll(/\b(\w+)=(\w+)\(`(T\d_\w+)`,(\w+)\)/g)].filter(m => m[3] === tier);
  check(cohorts.length === 1 && cohorts[0][2] === tier && bindings.length === 1 &&
    bindings[0][1] === cohorts[0][3] && asset.includes('function ' + bindings[0][2] + '(e,t){return t.map('), 'cohort');
  const blocks = [...asset.matchAll(/\b(\w+)=\[\{entrantId:([\s\S]*?)\}\],/g)].filter(m => m[1] === bindings[0][4]);
  check(blocks.length === 1, 'entrant list');
  const seen = new Set<string>();
  const entries = blocks[0][2].split('},{entrantId:').map(record => {
    const name = /^`([^`]+)`,displayName:`([^`]+)`,modelFamily:`[^`]+`,entrantTier:`(\w+)`,/.exec(record);
    check(name && !seen.has(name[1]), 'identity');
    const id = name[1];
    seen.add(id);
    const baseline = id === 'hitfactor';
    const context = id.endsWith('-context');
    const model = baseline ? 'Hitfactor' : models[id.replace(/-context$/, '')];
    const setting = baseline ? 'Specialized' : context ? 'Context LLM' : 'Zero-Shot';
    check(typeof model === 'string' && name[2] === model + (context ? ' (Context)' : '') &&
      name[3] === (baseline ? 'specialized_system' : context ? 'context_llm' : 'zero_shot_llm'), 'setting');
    const data = record.slice(name[0].length);
    const columns = /^significantChannels:(\d+),tauBAccuracy:([\d.]+),tauBCi95:\[([\d.]+),([\d.]+)\],tiesHalfAccuracy:([\d.]+),topQuintile3xRate:([\d.]+),topQuintile5xRate:([\d.]+),topQuintileFlopRate:([\d.]+),costUsd:(null|[\d.e-]+),latencyMs:(\d+),notes:`[^`]*`,audit:\[\[(.+)\]\]$/.exec(data);
    check(columns, 'fields');
    const [significant, score, low, high, ties, three, five, flop] = columns.slice(1, 9).map(Number);
    const cost = columns[9] === 'null' ? undefined : Number(columns[9]);
    const latency = Number(columns[10]) / 1000;
    check([score, low, high, ties, three, five, flop].every(x => x >= 0 && x <= 1) &&
      low <= score && score <= high && low < high && five <= three && significant <= 33 &&
      Number.isFinite(latency) && latency > 0 &&
      (baseline ? cost === undefined : cost !== undefined && Number.isFinite(cost) && cost > 0), 'values');
    const row = { model, setting, score: percent(score), low: percent(low), high: percent(high),
      ...(cost === undefined ? {} : { cost }),
      metrics: { ties05: percent(ties), hit3x: percent(three), hit5x: percent(five), flops: percent(flop), latency, significant } };
    // Match the page's single rounding step on the source fraction (for example, 0.7185).
    const display = (v: number) => (v * 100).toFixed(1) + '%';
    const label = baseline ? 'Specialized' : context ? 'With channel history' : 'No channel history';
    const preview = model + ' ' + label + ' ' + display(score) +
      ' 95% confidence interval [' + display(low) + ', ' + display(high) + ']';
    return { id, row, preview, audit: auditIn(columns[11], score, significant, baseline) };
  });
  check(entries.length === 1 + 2 * Object.keys(models).length, 'entrant count');
  return entries;
}

function stat(name: string, definition: string, unit: string): MeasureColumn {
  return { name, definition, unit, kind: 'stat', better: null };
}
function rate(name: string, definition: string, better: 'higher' | 'lower' = 'higher'): MeasureColumn {
  return { name, definition, unit: '%', kind: 'score', better };
}
const accuracy = rate('Accuracy', 'Ranking accuracy from Kendall’s tau-b. A random ordering scores 50%.');
const ties = rate('Ties at half credit', 'Pairwise prediction accuracy with half credit for a tie.');
const cost = stat('Cost', 'Reported cost per video. Hitfactor does not give a cost for its system.', 'USD');
const overall = [
  accuracy, stat('95% low', 'Lower bound of the accuracy interval.', '%'), stat('95% high', 'Upper bound of the accuracy interval.', '%'),
  ties, rate('3× breakout', 'Share of the predicted top fifth that reached three times the baseline.'),
  rate('5× breakout', 'Share of the predicted top fifth that reached five times the baseline.'),
  rate('Flops', 'Share of the predicted top fifth that the publisher counted as flops.', 'lower'),
  stat('Latency', 'Reported latency per video.', 'seconds'),
  stat('Significant channels', 'Channels the publisher marked significant out of 33.', 'count'), cost,
];
const byChannel: MeasureColumn[] = [
  stat('Videos', 'Number of videos on this channel.', 'count'), accuracy, ties,
  { name: 'Spearman ρ', definition: 'Rank correlation between predicted and observed views.', unit: 'correlation', kind: 'score', better: 'higher' },
  stat('Permutation p', 'Probability from the publisher’s permutation test.', 'probability'),
  stat('Significant', 'The publisher marks a channel 1 when p is below 0.05 and 0 otherwise.', 'indicator'),
  cost, stat('Latency', 'Reported latency per video on this channel.', 'ms'),
];

type Resolve = (name: string) => string | undefined;
export function readYtBench(page: string, asset: string, resolve: Resolve, retrieved: string) {
  const view = text(page);
  check(page.includes('data-testid="track1-section" data-horizon="7" data-tier="T2_PACKAGE"') &&
    view.includes('235 videos · 33 channels · 2026-W47') && view.includes('Show all 21 results'), 'comparison');
  const panels = [...page.matchAll(/<button\b[^>]*data-testid="pareto-point-([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
  check(panels.length === 5, 'preview count');
  const channels = channelsIn(asset);
  const packageRows = tierIn(asset, 'T2_PACKAGE');
  for (const [index, panel] of panels.entries()) {
    const { id, preview } = packageRows[index];
    check(panel[1] === id && text(panel[2]) === preview, 'preview');
  }
  const tables: MeasureTable[] = [];
  // Keep row anchors fixed if the publisher reorders entrants or channels.
  for (const tier of Object.keys(tiers) as Tier[]) {
    const entries = tier === 'T2_PACKAGE' ? [...packageRows] : tierIn(asset, tier);
    entries.sort((a, b) => a.id.localeCompare(b.id, 'en'));
    const scope = {
      source: URL, retrieved, locator: 'Day 7, ' + tier + ', 2026-W47 baseline preview',
      condition: 'The preview covers 235 videos on 33 channels. Each channel has the same weight in the overall accuracy.',
    };
    const key = 'day7-235-' + tier.toLowerCase().replace('_', '-');
    const title = tiers[tier];
    const participant = (row: LeaderboardRow) => {
      const model = row.setting === 'Specialized' ? undefined : resolve(row.model);
      return { label: row.model, ...(model ? { model } : {}), setting: row.setting };
    };
    if (tier !== 'T2_PACKAGE') tables.push({
      key, title, ...scope, columns: overall, rows: entries.map(({ row }) => {
        const m = row.metrics!;
        return { ...participant(row), values: [row.score, row.low!, row.high!, m.ties05, m.hit3x, m.hit5x, m.flops,
          m.latency, m.significant, row.cost ?? null] };
      }),
    });
    const order = channels.map((c, i) => ({ ...c, i })).sort((a, b) => a.handle.localeCompare(b.handle, 'en'));
    tables.push({
      key: key + '-channels', title: title + ' by channel', ...scope, columns: byChannel,
      rows: entries.flatMap(({ row, audit }) => order.map(({ handle, n, i }) => ({
        ...participant(row), setting: row.setting + ' · ' + handle, values: [n, ...audit[i]],
      }))),
    });
  }
  return { rows: checked(packageRows.map(e => e.row), 21), tables: { 'yt-bench': tables } };
}

async function snapshot(resolve: Resolve, retrieved: string) {
  const page = await fetchText(URL);
  const links = [...page.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*href="(\/assets\/BenchmarkLeaderboard-[a-zA-Z0-9_-]+\.js)"[^>]*>/g)];
  check(links.length === 1, 'leaderboard asset');
  return readYtBench(page, await fetchText('https://hitfactorapp.com' + links[0][1]), resolve, retrieved);
}

const board: Leaderboard = {
  benchmark: 'yt-bench',
  url: URL,
  feed: URL,
  terms: 'Hitfactor publishes yt-bench under the MIT License and robots.txt allows /benchmark.',
  costPer: 'task',
  headline: 'Day 7 title and thumbnail accuracy across 235 videos on 33 channels. The earlier 243-video results have a separate table. Cost and latency are per video.',
  exactMetrics: ['latency'],
  stats: {
    significant: { name: 'Significant channels out of 33', unit: 'count' },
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
  fetchWithTables: snapshot,
  async fetch() { return (await snapshot(() => undefined, new Date().toISOString().slice(0, 10))).rows; },
};
export default board;
