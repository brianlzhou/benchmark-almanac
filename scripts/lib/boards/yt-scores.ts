import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { text } from '../html.ts';
import { check, cohort, list, object, pages, published, release, type Fields, type Track } from './yt-release.ts';

export const aliases = {
  'Claude Opus 5.6': 'claude-opus-5-6', 'Claude Fable 5.2': 'claude-fable-5-2',
  'GPT-6.3 Astra': 'gpt-6-3-astra', 'Gemini 4 Neon': 'gemini-4-neon',
};
export const terms = 'Hitfactor publishes the results on its public leaderboard. Its robots.txt allows the three benchmark pages and their linked data.';

type Resolve = (name: string) => string | undefined;
type Entry = { id: string; row: LeaderboardRow; preview: string };
type Result = { entries: Entry[]; tables: MeasureTable[] };

const viewModels = new Map([
  ['hitfactor', 'Hitfactor'],
  ['anthropic/claude-opus-5.6-context', 'Claude Opus 5.6'],
  ['anthropic/claude-fable-5.2-context', 'Claude Fable 5.2'],
  ['openai/gpt-6.3-astra-context', 'GPT-6.3 Astra'],
]);
function hookModels(adapted: boolean) {
  const models = new Map([[adapted ? 'hitfactor-adapted-k100' : 'hitfactor-zeroshot-curve891', 'Hitfactor']]);
  for (const [label, id] of Object.entries(aliases)) models.set(id + (adapted ? '-ctx' : '-mm'), label);
  return models;
}

function number(x: unknown, min = 0, max = 1): number {
  check(typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max, 'numeric value');
  return x;
}
function latency(ms: unknown) {
  return number(ms, Number.MIN_VALUE, Number.MAX_VALUE);
}
// Shift the decimal in the published fraction once. Keep the original
// precision when a percentage does not round-trip through multiplication.
function pct(x: unknown) {
  const [digits, exponent = '0'] = String(number(x)).split('e');
  return Number(digits + 'e' + (Number(exponent) + 2));
}
const viewPct = (x: unknown) => Number(pct(x).toFixed(6));
function interval(value: unknown, ci: unknown, scale = pct) {
  const [lo, hi] = list(ci, 2, 'confidence interval');
  const score = scale(value), low = scale(lo), high = scale(hi);
  check(low < high && low <= score && score <= high, 'confidence bounds');
  return { score, low, high };
}
function participant(row: LeaderboardRow, resolve: Resolve) {
  const model = row.model === 'Hitfactor' ? undefined : resolve(row.model);
  return { label: row.model, ...(model ? { model } : {}), setting: row.setting };
}
function stat(name: string, definition: string, unit: string): MeasureColumn {
  return { name, definition, unit, kind: 'stat', better: null };
}
function rate(name: string, definition: string, better: 'higher' | 'lower' = 'higher'): MeasureColumn {
  return { name, definition, unit: '%', kind: 'score', better };
}
const bounds = (label: string) => [
  stat(label + ' low', 'Lower end of the 95% interval.', '%'),
  stat(label + ' high', 'Upper end of the 95% interval.', '%'),
];
function entries(values: unknown, group: 'views' | 'packaging' | '3a' | '3b') {
  const isHook = group === '3a' || group === '3b';
  const expected = isHook ? hookModels(group === '3b') : viewModels;
  const seen = new Set<string>();
  return list(values, expected.size, group + ' entrants').map(value => {
    const x = object(value, 'entrant');
    const id = x.entrantId;
    check(typeof id === 'string' && !seen.has(id), 'duplicate entrant');
    seen.add(id);
    const model = expected.get(id);
    const baseline = model === 'Hitfactor';
    const family = baseline ? 'hitfactor' : model?.startsWith('GPT-') ? 'openai' : model === 'Gemini 4 Neon' ? 'google' : 'anthropic';
    const tier = baseline ? (group === '3b' ? 'specialized_adapted' : 'specialized_system')
      : group === '3a' ? 'multimodal_llm' : 'context_llm';
    check(model && x.modelFamily === family && x.entrantTier === tier &&
      x.displayName === model + (isHook || baseline ? '' : ' (Context)'), 'entrant identity');
    if (group !== 'views') check(x.dataStatus === 'baseline_preview', 'entrant status');
    const price = isHook ? x.costUsdPerClip : x.costUsd;
    check(baseline ? price === (isHook ? 0 : null) : typeof price === 'number' && Number.isFinite(price) && price > 0, 'cost');
    const cost = price === null ? undefined : number(price, 0, Number.MAX_VALUE);
    const setting = baseline ? 'Specialized' : group === '3a' ? 'No channel history' : 'Context LLM';
    return { id, x, model, setting, baseline, cost };
  });
}

// Check the published bars before accepting a snapshot. The site rounds the
// source fraction in one step. For example, 0.6605 displays as 66.0%.
function preview(model: string, value: unknown, ci: unknown) {
  const display = (x: unknown) => (number(x) * 100).toFixed(1) + '%';
  const [lo, hi] = list(ci, 2, 'display bounds');
  return model + (model === 'Hitfactor' ? ' Specialized ' : ' Frontier LLM ') +
    display(value) + ' 95% confidence interval [' + display(lo) + ', ' + display(hi) + ']';
}
function verifyBars(page: string, records: Entry[], scope: string, sample: string, selected: string) {
  const controls = [...page.matchAll(/<button\b[^>]*aria-pressed="true"[^>]*>([\s\S]*?)<\/button>/g)];
  check(controls.length === 1 && text(controls[0][1]) === selected, 'selected comparison');
  check(page.split(scope).length === 2 && text(page).includes(sample + ' · ' + cohort), 'page settings');
  const panels = [...page.matchAll(/<button\b[^>]*data-testid="pareto-point-([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
  check(panels.length === records.length && panels.every((m, i) =>
    m[1] === records[i].id && text(m[2]) === records[i].preview), 'published preview');
}

// The wrapper pairs audits and channels by array position. The publisher
// has reused cohort names, so pin the ordered [ID, handle, video count]
// triples, not just the number of channels or the total video count.
const rosterSha256 = 'ca1159090d0c3f0f180b16b0b02c4df9b2071a6658aaa34f7c54002603dc354b';
function viewChannels(input: unknown[], expected: string) {
  const roster = input.map(item => {
    const [id, , handle, n] = list(item, 4, 'channel fields');
    check(typeof id === 'string' && /^UC[\w-]+$/.test(id) && typeof handle === 'string' &&
      /^@[\w.-]+$/.test(handle) && typeof n === 'number' && Number.isInteger(n) && n > 0, 'channel');
    return { id, handle, n };
  });
  const triples = roster.map(({ id, handle, n }) => [id, handle, n]);
  check(new Set(roster.map(c => c.id)).size === 40 && new Set(roster.map(c => c.handle)).size === 40 &&
    roster.reduce((sum, c) => sum + c.n, 0) === 253 &&
    createHash('sha256').update(JSON.stringify(triples)).digest('hex') === expected, 'ordered channel roster');
  return roster;
}

export function readViews(page: string, data: Fields, roster: unknown[], resolve: Resolve, retrieved: string, expectedRoster: string): Result {
  const channels = viewChannels(roster, expectedRoster);
  const track = object(data.track1, 'views');
  check(Object.keys(track).length === 2 && [7, 30].every(day =>
    Object.keys(object(track[day], 'horizon')).length === 3), 'view comparisons');
  const tables: MeasureTable[] = [];
  const primary: Entry[] = [];
  const accuracy = rate('Accuracy', 'Pairwise ranking accuracy from Kendall’s tau-b. Chance scores 50%.');
  const ties = rate('Ties at half credit', 'Pairwise prediction accuracy with half credit for a tie.');
  const costColumn = stat('Cost', 'Cost per video. Hitfactor gives no cost for its system.', 'USD');
  for (const day of [7, 30]) for (const tier of ['T1_TITLE', 'T2_PACKAGE', 'T3_HOOK']) {
    const group = object(object(track[day], 'horizon')[tier], tier);
    const active = day === 30 && tier !== 'T3_HOOK';
    check(group.dataStatus === 'baseline_preview' && group.cohortId === cohort && group.horizon === day &&
      group.tier === tier && group.evaluatedChannels === (active ? 40 : 0) && group.evaluatedVideos === (active ? 253 : 0), 'view cohort');
    if (!active) {
      list(group.entrants, 0, 'previously empty tier');
      continue;
    }
    const input = object(group.entrants, 'tier data');
    check(input.tier === tier, 'view tier');
    const results = entries(input.rows, 'views').map(({ x, id, model, setting, cost, baseline }) => {
      const audit = list(x.audit, 40, 'audit count').map((item, i) => {
        const [score, half, rho, p, flag, usd, ms] = list(item, 7, 'audit tuple');
        check(flag === (number(p) < 0.05) && (baseline ? usd === null : number(usd, 0, Number.MAX_VALUE) >= 0), 'audit flags');
        return [channels[i].n, viewPct(score), viewPct(half), number(rho, -1), number(p), Number(flag),
          usd === null ? null : number(usd, 0, Number.MAX_VALUE), latency(ms)];
      });
      const significant = audit.filter(a => a[5] === 1).length;
      const mean = (index: number) => audit.reduce((sum, a) => sum + a[index]!, 0) / audit.length;
      const bounds = interval(x.tauBAccuracy, x.tauBCi95, viewPct);
      const ties05 = viewPct(x.tiesHalfAccuracy);
      const hit3x = viewPct(x.topQuintile3xRate), hit5x = viewPct(x.topQuintile5xRate);
      const avgCost = audit.reduce((sum, a) => sum + a[0]! * (a[6] ?? 0), 0) / 253;
      check(x.significantChannels === significant && hit5x <= hit3x && Math.abs(mean(1) - bounds.score) <= 0.000101 &&
        Math.abs(mean(2) - ties05) <= 0.000101 && (cost === undefined || Math.abs(avgCost - cost) <= 0.00000101), 'channel summary');
      const row = { model, setting, ...bounds, ...(cost !== undefined && { cost }), preserveSourceNumbers: true as const,
        preserveCostPrecision: true as const, metrics: { ties05, hit3x, hit5x, flops: viewPct(x.topQuintileFlopRate),
          latency: latency(x.latencyMs) / 1000, significant } };
      return { id, row, audit, preview: preview(model, x.tauBAccuracy, x.tauBCi95) };
    });
    const scope = {
      source: pages.views, retrieved, locator: 'Day 30, ' + tier + ', ' + cohort + ' baseline preview',
      condition: 'The preview covers 253 videos on 40 channels. Each channel has equal weight. The models receive channel history.',
    };
    const title = tier === 'T1_TITLE' ? 'Day 30 · Title and concept' : 'Day 30 · Title and thumbnail';
    const key = 'day30-253-' + tier.toLowerCase().replace('_', '-');
    if (tier === 'T2_PACKAGE') primary.push(...results);
    results.sort((a, b) => a.id.localeCompare(b.id, 'en'));
    if (tier === 'T1_TITLE') tables.push({
      ...scope, key, title, columns: [accuracy, ...bounds('Accuracy'), ties,
        rate('3× breakout', 'Share of the top fifth that reached three times the baseline.'),
        rate('5× breakout', 'Share of the top fifth that reached five times the baseline.'),
        rate('Flops', 'Share of the predicted top fifth counted as flops.', 'lower'),
        stat('Latency', 'Time per video.', 'seconds'), stat('Significant channels', 'Channels with p below 0.05 out of 40.', 'count'), costColumn],
      rows: results.map(({ row: r }) => ({ ...participant(r, resolve), values: [r.score, r.low, r.high, r.metrics.ties05,
        r.metrics.hit3x, r.metrics.hit5x, r.metrics.flops, r.metrics.latency, r.metrics.significant, r.cost ?? null] })),
    });
    const order = channels.map((c, i) => ({ ...c, i })).sort((a, b) => a.handle.localeCompare(b.handle, 'en'));
    tables.push({
      ...scope, key: key + '-channels', title: title + ' by channel',
      columns: [stat('Videos', 'Videos on this channel.', 'count'), accuracy, ties,
        { name: 'Spearman ρ', definition: 'Rank correlation between predicted and observed views.', unit: 'correlation', kind: 'score', better: 'higher' },
        stat('Permutation p', 'Probability from the publisher’s permutation test.', 'probability'),
        stat('Significant', 'One if the permutation p-value is below 0.05. Zero otherwise.', 'indicator'),
        costColumn, stat('Latency', 'Reported time per video on this channel.', 'ms')],
      rows: results.flatMap(({ row, audit }) => order.map(({ handle, i }) =>
        ({ ...participant(row, resolve), setting: row.setting + ' · ' + handle, values: audit[i] }))),
    });
  }
  verifyBars(page, primary, 'data-testid="track1-section" data-horizon="30" data-tier="T2_PACKAGE"', '253 videos · 40 channels', 'Title + thumbnail');
  return { entries: primary, tables };
}

// The page uses the source's Wilson limits for title-only results and
// calculates them from the score and count for the other two filters.
function wilson(accuracy: number, n: number) {
  const z = 1.959963984540054;
  const denominator = 1 + z * z / n;
  const mid = (accuracy + z * z / (2 * n)) / denominator;
  const half = z * Math.sqrt(accuracy * (1 - accuracy) / n + z * z / (4 * n * n)) / denominator;
  return [mid - half, mid + half];
}
function packagingScore(input: Fields, key: string, pairs: number, source = false) {
  const x = object(input[key], key);
  const score = number(x.accuracy);
  check(x.pairs === pairs && Math.abs(2 * score * pairs - Math.round(2 * score * pairs)) < 1e-9, key + ' pairs');
  const limits = wilson(score, pairs);
  if (!source) return interval(score, limits);
  check(x.source === key && x.status === 'scored', key + ' status');
  const ci = list(x.ci95, 2, 'source interval');
  check(limits.every((v, i) => Math.abs(v - number(ci[i])) < 1e-12), key + ' bounds');
  return interval(score, ci);
}

// The source rounds these two proportions to six decimals. Each test
// contributes zero, half a point or a full point.
function gapRate(value: unknown, pairs: number) {
  const fraction = number(value);
  const nearest = Math.round(fraction * 2 * pairs) / (2 * pairs);
  check(Math.abs(fraction - nearest) <= 0.0000005, 'gap accuracy');
  return pct(fraction);
}

function readPackaging(page: string, data: Fields, resolve: Resolve, retrieved: string): Result {
  const track = object(data.track2, 'packaging');
  check(track.cohortId === cohort && track.dataStatus === 'baseline_preview', 'packaging release');
  const results = entries(track.entrants, 'packaging').map(({ id, x, model, setting, cost }) => {
    check(x.commitSha === null && x.totalPairs === 263 && x.clearGapPairs === 134 && x.strongGapPairs === 82, 'packaging samples');
    const bySource = object(x.bySource, 'source groups');
    const byMode = object(x.byModality, 'modalities');
    check(Object.keys(bySource).length === 2 && Object.keys(byMode).length === 3, 'packaging groups');
    const title = packagingScore(bySource, 'public_parallel', 48, true);
    const studio = packagingScore(bySource, 'studio', 215, true);
    const thumbnail = packagingScore(byMode, 'thumbnail', 67);
    const both = packagingScore(byMode, 'both', 148);
    const all = interval(x.weightedAccuracy, x.weightedCi95);
    check(packagingScore(byMode, 'title', 48).score === title.score &&
      Math.abs((thumbnail.score * 67 + both.score * 148) / 215 - studio.score) < 1e-10 &&
      Math.abs((title.score * 48 + studio.score * 215) / 263 - all.score) < 1e-10, 'packaging weights');
    const [low, high] = wilson(number(x.weightedAccuracy), 263);
    check(Math.abs(low * 100 - all.low) < 1e-10 && Math.abs(high * 100 - all.high) < 1e-10, 'interval for all pairs');
    const row = {
      model, setting, ...all, ...(cost !== undefined && { cost }), preserveSourceNumbers: true as const, preserveCostPrecision: true as const,
      metrics: { singlePass: pct(x.singlePassAccuracy), flips: pct(x.flipRate), bias: number(x.positionBiasPp, -100, 100),
        latency: latency(x.latencyMs), clear: gapRate(x.clearGapAccuracy, 134), strong: gapRate(x.strongGapAccuracy, 82) },
    };
    const values = [title, thumbnail, both, studio].flatMap(r => [r.score, r.low, r.high]);
    return { id, row, values, preview: preview(model, x.weightedAccuracy, x.weightedCi95) };
  });
  verifyBars(page, results, 'data-testid="track2-section"', '263 pairs', 'All tests');
  const groups = [
    ['Title', '48 public title pairs from 37 channels.'],
    ['Thumbnail', '67 YouTube Studio pairs with different thumbnails.'],
    ['Both', '148 YouTube Studio pairs with different titles and thumbnails.'],
    ['Studio', 'All 215 YouTube Studio pairs from 97 videos.'],
  ];
  const table: MeasureTable = {
    key: 'v2-source-and-modality', title: 'Accuracy by source and input', retrieved, source: pages.packaging,
    locator: 'Packaging A/B, Full results by source and input filters, ' + cohort,
    condition: 'The 263 pairs include 48 title tests and 215 Studio tests. Each pair appears in both orders. Ties earn half credit.',
    note: 'The title tests form the public source. Studio combines the thumbnail and both-input tests. The page calculates the two Studio subgroup intervals with the Wilson formula.',
    columns: groups.flatMap(([label, detail]) => [rate(label, detail), ...bounds(label)]), displayDecimals: 2,
    rows: results.map(({ row, values }) => ({ ...participant(row, resolve), values })),
  };
  return { entries: results, tables: [table] };
}

function readHooks(page: string, data: Fields, resolve: Resolve, retrieved: string): Result {
  const track = object(data.track3, 'hooks');
  check(track.cohortId === cohort && track.dataStatus === 'baseline_preview' && Object.keys(track).length === 4, 'hook release');
  const tables: MeasureTable[] = [];
  const primary: Entry[] = [];
  for (const sub of ['3a', '3b'] as const) {
    const one = sub === '3b';
    const group = object(track[one ? 'channelAdapted' : 'zeroShot'], sub);
    const videos = one ? 150 : 267, channels = one ? 1 : 5;
    const mainPairs = one ? 2331 : 2943, broadPairs = one ? 7433 : 8968;
    check(group.dataStatus === 'baseline_preview' && group.subTrack === sub &&
      group.cohortId === (one ? 'track3b_1ch_150' : 'track3a_5ch_267') && group.evaluatedChannels === channels &&
      group.majorChannels === channels && group.evaluatedVideos === videos, sub + ' sample');
    const results = entries(group.entrants, sub).map(({ id, x, model, baseline, cost, setting }) => {
      const history = one ? (baseline ? 100 : 10) : null;
      check(x.subTrack === sub && x.kHistory === history && x.evaluatedChannels === channels &&
        x.majorChannels === channels && x.evaluatedVideos === videos && x.studyPairs === mainPairs &&
        x.broadPairs === broadPairs && typeof x.paretoOptimal === 'boolean' && cost !== undefined, 'hook fields');
      function score(part: 'study' | 'broad', pairs: number) {
        const macro = number(x[part + 'Accuracy']), micro = number(x[part + 'MicroAccuracy']);
        const ci = x[part + 'Ci95'];
        check(x[part + 'MajorMacroAccuracy'] === macro && JSON.stringify(x[part + 'MajorCi95']) === JSON.stringify(ci) &&
          Math.abs(micro * pairs * 2 - Math.round(micro * pairs * 2)) < 1e-7, 'hook summary');
        if (one) {
          check(ci === null && macro === micro, 'single-channel bounds');
          return { score: pct(macro), low: undefined, high: undefined, micro: pct(micro) };
        }
        return { ...interval(macro, ci), micro: pct(micro) };
      }
      const study = score('study', mainPairs), broad = score('broad', broadPairs);
      // The common cost column treats zero as unknown. Keep the publisher's
      // explicit zero in the per-clip metric and the single-channel table.
      const metrics = {
        pairWeighted: study.micro, broad: broad.score, broadWeighted: broad.micro,
        rho: number(x.spearmanRho, -1), q4q1: number(x.q4MinusQ1AwrPp, -100, 100), clipCost: cost,
        latency: latency(x.latencyMs), pareto: Number(x.paretoOptimal),
      };
      const row = {
        model, setting, score: study.score, low: study.low, high: study.high,
        ...(cost > 0 && { cost }), preserveSourceNumbers: true as const, preserveCostPrecision: true as const, metrics,
      };
      if (!one) primary.push({ id, row, preview: preview(model, x.studyAccuracy, x.studyCi95) });
      return { row, study, broad, metrics, history };
    });
    const scope = { source: pages.hooks, retrieved, locator: 'Hook prediction, ' + sub + ', ' + cohort, displayDecimals: 2 };
    if (!one) tables.push({
      ...scope, key: 'v2-across-broad', title: 'Across channels · Smaller retention gaps',
      condition: 'The minimum gap falls from 0.15 to 0.05. This comparison covers 8,968 video pairs across five channels without prior examples.',
      columns: [rate('Accuracy', 'Accuracy with equal weight per channel.'), ...bounds('Accuracy'),
        rate('Pair-weighted accuracy', 'Accuracy with equal weight per pair.')],
      rows: results.map(({ row, broad }) => ({
        ...participant(row, resolve), values: [broad.score, broad.low!, broad.high!, broad.micro],
      })),
    });
    else tables.push({
      ...scope, key: 'v2-single-channel', title: 'Single channel · Future uploads',
      condition: 'The study covers 150 uploads. Hitfactor uses up to 100 prior curves. The other systems receive ten labeled examples.',
      note: 'The publisher supplies no single-channel confidence intervals. It reports 73.1% for Hitfactor with ten prior videos separately.',
      columns: [stat('History', 'Maximum number of prior examples.', 'videos'),
        rate('Accuracy', 'Results on 2,331 pairs at the 0.15 minimum gap.'),
        rate('Broad accuracy', 'Results on 7,433 pairs at the 0.05 minimum gap.'),
        { name: 'Spearman ρ', definition: 'Rank correlation with retention.', kind: 'score', unit: 'correlation', better: 'higher' },
        stat('Q4 minus Q1', 'Difference in the publisher’s AWR measure.', 'percentage points'),
        stat('Cost', 'Reported cost per clip.', 'USD'), stat('Latency', 'Reported time per clip.', 'ms'),
        stat('Pareto frontier', 'One marks a system on the publisher’s Pareto frontier.', 'indicator')],
      rows: results.map(({ row, study, broad, metrics: m, history }) => ({
        ...participant(row, resolve), setting: row.setting + ' · ' + history + ' prior videos',
        values: [history, study.score, broad.score, m.rho, m.q4q1, m.clipCost, m.latency, m.pareto],
      })),
    });
  }
  verifyBars(page, primary, 'data-testid="track3-section" data-subtrack="3a"', '267 videos · 5 channels', 'Across channels');
  return { entries: primary, tables };
}

const ids = { views: 'yt-bench', packaging: 'yt-bench-packaging', hooks: 'yt-bench-hooks' };
export function readTrack(track: Track, page: string, asset: string, resolve: Resolve, retrieved: string) {
  const { data, channels } = release(asset);
  const result = track === 'views' ? readViews(page, data, channels, resolve, retrieved, rosterSha256)
    : track === 'packaging' ? readPackaging(page, data, resolve, retrieved) : readHooks(page, data, resolve, retrieved);
  return { rows: result.entries.map(e => e.row), tables: { [ids[track]]: result.tables } };
}

export function ytBoard(track: Track, metadata: Pick<Leaderboard, 'headline' | 'chart' | 'stats'>): Leaderboard {
  async function snapshot(resolve: Resolve, retrieved: string) {
    const { page, asset } = await published(track);
    return readTrack(track, page, asset, resolve, retrieved);
  }
  return {
    ...metadata, benchmark: ids[track], url: pages[track], feed: pages[track], terms, costPer: 'task',
    aliasesOnly: true, aliases, retainParticipants: true,
    fetchWithTables: snapshot,
    async fetch() { return (await snapshot(() => undefined, new Date().toISOString().slice(0, 10))).rows; },
  };
}
