// Rapidata's result pages embed separate fits for active and retired models.
// The existing unfiltered extractor cannot select the Physics v1 refit.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { rapidataPreview } from './rapidata-preview.ts';
import { fetchText } from '../util.ts';
import { jsonAfter, nextFlight, text } from '../html.ts';
import {
  PRICE_PER_IMAGE_STAT, PRICE_PER_MTOK_STAT, PRICE_PER_SAMPLE_STAT, PRICE_PER_VIDEO_SECOND_STAT,
  type RapidataParticipant,
} from './rapidata-rsc.ts';

type Unit = 'UsdPerImage' | 'UsdPerVideoSecond' | 'UsdPerSample';
export interface FitSpec {
  benchmark: string;
  slug: string;
  benchmarkId: string;
  edition: string;
  summary: string;
  unit: Unit;
  refit?: { id: string; name: string };
  unscored?: [id: string, model: string, lab: string, cost?: { unit: 'UsdPerMillionTokens'; amountUsd: number }];
  axes: [id: string, name: string, inverse: boolean, weight: number, include: string[], exclude: string[]][];
  // Default price unit unless a price was missing or billed per million tokens.
  participantIdsSha256: string;
  previous: [model: string, lab: string, unit?: 'UsdPerMillionTokens' | null][];
}
type Query = {
  queryKey: [string, unknown, unknown]; queryHash: string;
  state: { status: string; error: unknown; isInvalidated: boolean; data: {
    page: number; pageSize: number; total: number; totalPages: number; totalResponses: number; items: unknown[];
  } };
};
type Participant = RapidataParticipant & { status: string };
type Axis = {
  id: string; name: string; isInversed: boolean; weight: number; includedTags: string[]; excludedTags: string[];
  minResponses: number; scoreScale: number; scoreShift: number; isHidden: boolean; isExcludedFromOverall: boolean;
};
const prices = {
  UsdPerImage: PRICE_PER_IMAGE_STAT,
  UsdPerVideoSecond: PRICE_PER_VIDEO_SECOND_STAT,
  UsdPerSample: { ...PRICE_PER_SAMPLE_STAT, ...PRICE_PER_MTOK_STAT },
};
const filters = ['tags', 'leaderboards', 'countries', 'languages', 'genders', 'ageBuckets', 'occupations'];
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const label = (v: unknown): v is string => typeof v === 'string' && !!v && v.trim() === v;
function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Rapidata: ' + why);
}

function pageData(q: Query) {
  const { data, status, error, isInvalidated } = q.state;
  check(status === 'success' && error === null && isInvalidated === false &&
    isDeepStrictEqual(q.queryKey, JSON.parse(q.queryHash)), 'stale or inconsistent query');
  check(data.page === 1 && data.totalPages === 1 && Number.isSafeInteger(data.total) && data.total > 0 &&
    data.pageSize >= data.total && Array.isArray(data.items) && data.items.length === data.total, 'incomplete page');
  return data;
}

function activeFit(spec: FitSpec, queries: Query[]) {
  const dimensions = queries.filter(q => q.queryKey[0] === 'leaderboards' && q.queryKey[2] === spec.benchmarkId);
  check(dimensions.length === 1 && dimensions[0].queryKey[1] === 1, 'missing or ambiguous dimensions');
  const axes = pageData(dimensions[0]).items as Axis[];
  check(axes.length === spec.axes.length && spec.axes.every(expected => {
    const axis = axes.find(a => a.id === expected[0]);
    return axis && axis.scoreScale === 1 && axis.scoreShift === 0 && axis.minResponses === 5 &&
      axis.isHidden === false && axis.isExcludedFromOverall === false && isDeepStrictEqual(expected,
        [axis.id, axis.name, axis.isInversed, axis.weight, axis.includedTags, axis.excludedTags]);
  }), 'changed dimension, weight or direction');

  const active = [];
  for (const q of queries) {
    const [kind, id, raw] = q.queryKey;
    if (kind !== 'benchmark-standings-query' || id !== spec.benchmarkId) continue;
    const p = raw as Record<string, unknown>;
    check(q.queryKey.length === 3 && typeof p?.includeDeprecated === 'boolean', 'ambiguous retirement filter');
    if (p.includeDeprecated) continue;
    check(p.weighted === false && Array.isArray(p.participants) && Object.keys(p).length === filters.length + 3 &&
      filters.every(k => Array.isArray(p[k]) && p[k].length === 0), 'unexpected filter');
    const { items, totalResponses, total, pageSize } = pageData(q);
    check(pageSize === total && Number.isSafeInteger(totalResponses) && totalResponses > 0, 'incomplete standings');
    active.push({ filter: p.participants as string[], items: items as Participant[], totalResponses });
  }

  const whole = active.find(q => !q.filter.length);
  check(whole && active.length === (spec.refit ? 2 : 1), 'missing or ambiguous active fit');
  if (!spec.refit) return whole;
  // Removing the real video after fitting gives different Elo and intervals.
  // Require the publisher's second fit for exactly the remaining participants.
  const selected = active.find(q => q.filter.length);
  const original = new Map(whole.items.map(p => [p.id, p]));
  const baseline = original.get(spec.refit.id);
  check(selected && baseline?.name === spec.refit.name && baseline.lab === 'Ground truth' &&
    baseline.benchmarkId === spec.benchmarkId && baseline.isPublic === true && baseline.isDeprecated === false &&
    baseline.isCandidate === false && finite(baseline.score) && original.size === whole.items.length &&
    original.size === spec.previous.length + 1, 'missing Physics reference or refit');
  original.delete(spec.refit.id);
  check(isDeepStrictEqual([...original.keys()].sort(), [...selected.filter].sort()) &&
    selected.items.length === original.size && selected.items.every(p => {
      const other = original.get(p.id);
      return other && other.name === p.name && other.lab === p.lab && other.benchmarkId === p.benchmarkId &&
        other.isPublic === true && other.isDeprecated === false && other.isCandidate === false &&
        isDeepStrictEqual(other.cost, p.cost) && finite(other.score) && p.score !== other.score &&
        finite(p.responseCount) && finite(other.responseCount) && p.responseCount < other.responseCount;
    }), 'wrong Physics participant pool or unrefitted rating');
  return selected;
}

function visibleRanks(page: string, refit: boolean) {
  const section = page.split('Models ✓ All models ');
  check(section.length === 2 && section[1].includes(' Categories ') &&
    section[1].startsWith('Include real footage ') === refit, 'missing or ambiguous model selector');
  const selector = section[1].split(' Categories ')[0].replace(/^Include real footage /, '');
  const matches = [...selector.matchAll(/(.+?) #(\d+)(?: |$)/g)];
  const ranks = new Map(matches.map(m => [m[1], Number(m[2])]));
  check(ranks.size === matches.length && matches.map(m => m[0]).join('') === selector, 'ambiguous selector labels');
  return ranks;
}

export function readFit(spec: FitSpec, input: unknown, page: string) {
  const archive = !!spec.refit;
  const version = page.replace(/, last updated on \d{4}-\d\d-\d\d\./g, '.');
  check(Array.isArray(input) && version.includes('Results correspond to ' + spec.edition + '. Data & export') &&
    page.includes('You are viewing an archived release.') === archive, 'unexpected edition');
  const { items, totalResponses } = activeFit(spec, input);
  const ranks = visibleRanks(page, archive);
  // In the sortable table the logo and the model column both carry
  // the complete model name. Check both against the same participant.
  const table = rapidataPreview(page, spec.axes.length !== 1);
  const ids = new Set<string>(), labels = new Map<string, Participant>();
  const rows: LeaderboardRow[] = [], evaluating: string[] = [], preview: string[] = [];
  let responses = 0, wins = 0, matches = 0, last = Infinity, rank = 0;
  let registration = '';
  for (const r of items) {
    const { id, name, lab, score, cost, confidenceInterval: ci, responseCount, totalMatches } = r;
    check(label(id) && !ids.has(id) && label(name) && !labels.has(name) && label(lab) &&
      r.benchmarkId === spec.benchmarkId && r.status === 'Idle' && r.isPublic === true && r.isDeprecated === false &&
      r.isCandidate === false && r.isPartiallyEvaluated === false && typeof r.isEvaluating === 'boolean' &&
      r.proprietaryName === null && (r.licenseType === null || r.licenseType === 'OpenSource' ||
        r.licenseType === 'Proprietary'), 'invalid participant or duplicate identity');
    ids.add(id);
    labels.set(name, r);
    if (spec.unscored && (id === spec.unscored[0] || name === spec.unscored[1])) {
      check(isDeepStrictEqual(spec.unscored.slice(0, 3), [id, name, lab]), 'changed registered participant');
    }
    if (score === null) {
      check(isDeepStrictEqual(spec.unscored?.slice(0, 3), [id, name, lab]) && !r.isEvaluating && r.wins === 0 && totalMatches === 0 &&
        responseCount === 0 && (ci as unknown) === '$undefined' && isDeepStrictEqual(cost, spec.unscored?.[3] ?? null),
        'unexpected unscored participant');
      registration = name;
      continue;
    }
    check(finite(score) && score <= last && ci && finite(ci.lowerOffset) && finite(ci.upperOffset) &&
      ci.lowerOffset > 0 && ci.upperOffset > 0, 'invalid rating or interval');
    check(finite(responseCount) && Number.isSafeInteger(responseCount) && responseCount > 0 &&
      finite(totalMatches) && totalMatches > 0 && finite(r.wins) && r.wins >= 0 && r.wins <= totalMatches, 'invalid comparisons');
    responses += responseCount;
    wins += r.wins;
    matches += totalMatches;
    if (r.isEvaluating) evaluating.push(name);

    const metrics: Record<string, number> = {
      lowerOffset: ci.lowerOffset, upperOffset: ci.upperOffset, responses: responseCount, wins: r.wins, totalMatches,
    };
    if (cost !== null) {
      check(cost && finite(cost.amountUsd) && cost.amountUsd >= 0 &&
        (cost.unit === spec.unit || spec.unit === 'UsdPerSample' && cost.unit === 'UsdPerMillionTokens'), 'unexpected price');
      const key = cost.unit === 'UsdPerMillionTokens' ? 'pricePerMtok' : cost.unit === 'UsdPerSample'
        ? 'pricePerSample' : cost.unit === 'UsdPerImage' ? 'pricePerImage' : 'pricePerVideoSecond';
      metrics[key] = cost.amountUsd;
    }
    const displayed = Math.round(score);
    if (displayed !== Math.round(last)) rank = rows.length + 1;
    const published = ranks.get(name);
    check(published && (archive || published === rank), 'selector disagrees with standings');
    // Physics v1 has a conflicting selector. Do not copy its ranks or create new ones.
    if (!archive) metrics.publishedRank = published;
    last = score;
    const open = r.licenseType === null ? undefined : r.licenseType === 'OpenSource';
    if (preview.length < 12) {
      check(Math.round(ci.lowerOffset) === Math.round(ci.upperOffset), 'ambiguous display interval');
      const shown = [name, ...(table.logo ? [name] : []), ...(open ? ['Open Weights'] : []), lab, displayed, '±' + Math.round(ci.lowerOffset), '—'];
      preview.push((archive ? '' : published + ' ') + shown.join(' '));
    }
    const row = {
      model: name, submitter: lab, score, open, metrics,
      low: score - ci.lowerOffset, high: score + ci.upperOffset,
      preserveScorePrecision: true, preserveSourceNumbers: true,
    } as const;
    rows.push(row);
  }

  // Check the publisher's public participant IDs in the pinned order. Ranks and new entrants can change.
  const pinnedIds = spec.previous.map(([name, lab, unit = spec.unit]) => {
    const prior = labels.get(name);
    check(prior && prior.lab === lab && prior.score !== null, 'missing previous participant');
    check(unit === null || prior.cost?.unit === unit, 'missing or changed previous price unit');
    return prior.id;
  });
  const fingerprint = createHash('sha256').update(JSON.stringify(pinnedIds)).digest('hex');
  check(fingerprint === spec.participantIdsSha256, 'participant ID changed');
  check(responses === 2 * totalResponses && Math.abs(2 * wins - matches) < 1e-6, 'unbalanced comparison totals');
  check(ranks.size === rows.length && rows.length >= spec.previous.length, 'incomplete model selector');
  // Use the visible table for the first twelve ratings and margins. Read rank
  // numbers from the selector alone when that source agrees with the ratings.
  check(table.count === rows.length, 'wrong preview count');
  const visible = table.text.split(' — ').map((value, i, all) => {
    const entry = i === all.length - 1 ? value : value + ' —';
    check(/^\d+ /.test(entry), 'missing preview rank');
    return archive ? entry.replace(/^\d+ /, '') : entry;
  });
  check(isDeepStrictEqual(visible, preview), 'visible ratings disagree');

  const headline = ['Rapidata fits Elo ratings to human comparisons.', spec.summary,
    evaluating.length ? 'Evaluation continues for ' + evaluating.join(', ') + '.' : '',
    registration ? 'Rapidata lists no score for ' + registration + '.' : ''].filter(Boolean).join(' ');
  return { rows, headline };
}

export function rapidataFit(spec: FitSpec): Leaderboard {
  const url = 'https://www.benchmark.ai/' + spec.slug;
  const stats: Record<string, BoardStat> = {
    lowerOffset: { name: 'Distance to lower 95% confidence limit', unit: 'elo' },
    upperOffset: { name: 'Distance to upper 95% confidence limit', unit: 'elo' },
    responses: { name: 'Human responses', unit: 'count' },
    wins: { name: 'Pairwise wins', unit: 'count', note: 'Rapidata can award fractional credit.' },
    totalMatches: { name: 'Pairwise matches', unit: 'count', note: 'Rapidata can report fractional match totals.' },
    ...prices[spec.unit],
  };
  if (!spec.refit) stats.publishedRank = { name: 'Published rank', unit: 'count', better: 'lower' };
  return {
    benchmark: spec.benchmark, url, feed: url, stats, exactMetrics: Object.keys(stats),
    terms: 'Rapidata publishes these results on benchmark.ai. Attribution remains with Rapidata.',
    headlineFromFeed: true,
    async fetch() {
      const html = await fetchText(url, { redirect: 'error' }, 1);
      const flight = nextFlight(html), marker = '"mutations":[],"queries":';
      check(flight.split(marker).length === 2 && flight.split('"queries":').length === 2, 'missing or ambiguous query cache');
      const fit = readFit(spec, jsonAfter<unknown>(flight, marker), text(html));
      this.headline = fit.headline;
      return fit.rows;
    },
  };
}
