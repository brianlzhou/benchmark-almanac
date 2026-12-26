import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { bodyHooks, fetchText, parseCsv, today } from '../util.ts';

const site = 'https://www.bibimodel.com';
const url = site + '/leaderboard/';
// BiBi kept /v1/ in the address when it switched from blind job means to a new scale.
const feed = site + '/data/v1/leaderboard.json';
const download = url + 'bibimodel-v2.csv';
const publisher = 'BiBi Model AI Benchmark Lab';
const license = 'https://creativecommons.org/licenses/by/4.0/';
const rubric = 'BiBi Score v2.0 — Pure weighted 8-dimension capability score (0-100). Cost efficiency is isolated in valueScore (0.65 * overallScore + 0.35 * logCostEfficiency) so budget models never artificially outrank flagships.';

const dimensions = {
  Image: [
    ['textAccuracy', 'Text & Posters', 16],
    ['photorealism', 'Photorealism', 15],
    ['productIntegrity', 'Product & Ecom', 13],
    ['characterConsistency', 'Identity & Sheets', 11],
    ['promptAdherence', 'Prompt Adherence', 14],
    ['aestheticCraft', 'Aesthetic & Art', 11],
    ['resolutionDetail', '2K/4K Detail', 10],
    ['reliability', 'First-Pass Rate', 10],
  ],
  Video: [
    ['motionPhysics', 'Motion & Physics', 16],
    ['temporalConsistency', 'Long-Take Continuity', 15],
    ['cameraControl', 'Camera Choreography', 13],
    ['visualFidelity', '1080p/4K Visuals', 14],
    ['nativeAudio', 'Native Audio & Sync', 11],
    ['characterActing', 'Human Acting & Hands', 11],
    ['commercialAd', '9:16 Product & Text', 10],
    ['reliability', 'First-Pass Rate', 10],
  ],
} as const;
type Kind = keyof typeof dimensions;
type Dimension = { key: string; label: string; weight: number };
type Entry = {
  rank: number; model: string; maker: string; slug: string; tier: string; evidenceUrl: string;
  overallScore: number; valueScore: number; evalMethod: string; sampleCount: number;
  dimensions: Record<string, number>; bestFor: string; avgCostUsd: number; costLabel: string;
};
type Feed = {
  schemaVersion: string; updated: string; publisher: string; license: string; citation: string; rubric: string;
  imageDimensions: Dimension[]; videoDimensions: Dimension[];
  overallImageRankings: Entry[]; overallVideoRankings: Entry[];
};

// Match only reviewed variants. BiBi spells out Pro = Sunburst and Fast = Flare on
// /models/gpt-image-2-6/. A bare GPT Image 2.5 does not identify either 2.5 variant.
const matches: Record<Kind, Record<string, [string, string, string]>> = {
  Image: {
    'GPT Image 2.6 Pro': ['OpenAI', 'gpt-image-2-6', 'gpt-image-2-6-sunburst'],
    'GPT Image 2.6 Fast': ['OpenAI', 'gpt-image-2-6-flare', 'gpt-image-2-6-flare'],
    'Nano Banana 3': ['Google', 'nano-banana-3', 'nano-banana-3'],
    'Nano Banana 2.1': ['Google', 'nano-banana-2-1', 'gemini-nano-banana-2-1'],
    'Seedream 5.5': ['ByteDance', 'seedream-5-5', 'seedream-5-5'],
    'Seedream 5.0 Pro': ['ByteDance', 'seedream-5-0-pro', 'seedream-5-0-pro'],
    'Kling Image 4.0': ['Kuaishou', 'kling-image-4-0', 'kling-image-4-0'],
    'Grok Image 2.0': ['xAI', 'grok-image-2-0', 'grok-imagine-image-2-0'],
    'Z-Image Turbo': ['Tongyi-MAI', 'z-image-turbo', 'z-image-turbo'],
    'Ideogram 4.5': ['Ideogram', 'ideogram-4-5', 'ideogram-4-5'],
  },
  Video: {
    'Seedance 2.6': ['ByteDance', 'seedance-2-6', 'dreamina-seedance-2-6'],
    'Seedance 2.6 Flash': ['ByteDance', 'seedance-2-6-flash', 'dreamina-seedance-2-6-flash'],
    'Seedance 2.5': ['ByteDance', 'seedance-2-5', 'dreamina-seedance-2-5'],
    'Kling 4.5 Preview': ['Kuaishou', 'kling-4-5', 'kling-4-5-preview'],
    'HappyWan Prime': ['Alibaba', 'happywan-prime', 'happywan-prime'],
    'PixVerse V7': ['PixVerse', 'pixverse-v7', 'pixverse-v7'],
    'MiniMax H3 Max': ['MiniMax', 'minimax-h3-max', 'minimax-h3-max'],
    'Kling 4.0': ['Kuaishou', 'kling-4-0', 'kling-4-0'],
    'FLUX 3.1 Video': ['Black Forest Labs', 'flux-3-1-video', 'flux-3-1-video'],
    'Grok Video 1.5': ['xAI', 'grok-video-1-5', 'grok-imagine-video-1-5'],
    'MiniMax H3': ['MiniMax', 'minimax-h3', 'minimax-h3'],
    'Gemini Omni 1.2 Flash': ['Google', 'gemini-omni-1-2-flash', 'gemini-omni-1-2-flash'],
    'Wan 3.0': ['Alibaba', 'wan-3-0', 'wan3-0'],
    // The legacy Sora entry links to a retirement notice covering the entire family.
  },
};

function check(ok: unknown, issue: string): asserts ok {
  if (!ok) throw new Error('BiBi v2: ' + issue);
}
const valid = (s: string) => typeof s === 'string' && s.length > 0 && s === s.trim() && !/[<>\x00-\x1f]|\s{2}/.test(s);
const rating = (v: number) => Number.isFinite(v) && v >= 0 && v <= 100 && Number.isInteger(v * 10);

export function readBibiV2(json: string, csv: string) {
  const d: Feed = JSON.parse(json);
  check(d.schemaVersion === '2.0.0' && d.rubric === rubric, 'scoring rule changed');
  check(d.publisher === publisher + ' (' + site + ')' && d.license === license &&
    d.citation === publisher + ' (' + d.updated + '). BiBi Score v2.0 Multi-Dimension AI Model Benchmark Dataset. ' + url,
    'publisher, citation or license changed');
  check(/^\d{4}-\d\d-\d\d$/.test(d.updated) && d.updated >= '2026-12-26' && d.updated <= today() &&
    Number.isFinite(Date.parse(d.updated)) && new Date(d.updated).toISOString().slice(0, 10) === d.updated, 'invalid release date');

  // Require the same models, scores and review methods in both public exports.
  const header = 'category,rank,model,maker,tier,overall_score,value_score,avg_cost_usd,cost_label,eval_method,best_for,evidence_url';
  check(csv.split(/[\r\n]/, 1)[0] === header, 'CSV header changed');
  // parseCsv deliberately ignores surplus columns. Check row widths here, before losing those fields.
  const lines = csv.trimEnd().split(/\r?\n/).slice(1);
  const field = /^(?:"(?:[^"]|"")*"|[^",]*)(?:,(?:"(?:[^"]|"")*"|[^",]*)){11}$/;
  check(lines.every(line => field.test(line)), 'malformed CSV row');
  const cells = parseCsv(csv);
  const byRank = new Map(cells.map(r => [r.category + '/' + r.rank, r]));
  check(cells.length === byRank.size, 'duplicate CSV rank');

  function ranking(kind: Kind, fields: Dimension[], records: Entry[]) {
    const weights = dimensions[kind];
    check(Array.isArray(fields) && fields.length === weights.length && weights.every(([key, label, weight]) =>
      fields.some(f => f.key === key && f.label === label && f.weight === weight / 100)), kind + ' dimension or weight changed');
    check(Array.isArray(records) && records.length >= 18, kind + ' ranking incomplete');
    const names = new Set<string>(), slugs = new Set<string>();
    const ranked = records.toSorted((a, b) => a.rank - b.rank);
    return ranked.map((r, i): LeaderboardRow => {
      check(r && valid(r.model) && valid(r.maker) && valid(r.slug) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug) &&
        !names.has(r.model.toLowerCase()) && !slugs.has(r.slug), 'invalid or duplicate model');
      names.add(r.model.toLowerCase());
      slugs.add(r.slug);
      if (Object.hasOwn(matches[kind], r.model)) {
        const [maker, slug] = matches[kind][r.model];
        check(r.maker === maker && r.slug === slug, 'model identity changed');
      }
      check(valid(r.evidenceUrl) && /^\/(?:[a-z0-9-]+\/)+$/.test(r.evidenceUrl), 'invalid evidence path');
      const link = site + r.evidenceUrl;
      check(valid(r.tier) && valid(r.costLabel) && valid(r.bestFor) &&
        Number.isFinite(r.avgCostUsd) && r.avgCostUsd >= 0, 'invalid CSV comparison fields');
      check(r.rank === i + 1 && rating(r.overallScore) && rating(r.valueScore) &&
        (!i || ranked[i - 1].overallScore >= r.overallScore), 'invalid rank or score');
      check((r.evalMethod === 'AI Lab Verified' || r.evalMethod === 'Human+AI Lab') &&
        Number.isSafeInteger(r.sampleCount) && r.sampleCount > 0, 'unknown method or sample count');
      check(r.dimensions && Object.keys(r.dimensions).length === weights.length, 'dimension count');
      let weighted = 0;
      const metrics: Record<string, number> = {};
      for (const [key, , weight] of weights) {
        const value = r.dimensions[key];
        check(rating(value) && Number.isInteger(value), 'invalid ' + key);
        weighted += weight * value;
        metrics[key] = value;
      }
      // Compare in hundredths. Values at x.x5 can round either way in the published data.
      check(Math.abs(Math.round(r.overallScore * 100) - weighted) <= 5, 'headline disagrees with dimensions');
      const k = kind + '/' + r.rank, row = byRank.get(k);
      check(row && row.model === r.model && row.maker === r.maker && row.tier === r.tier &&
        row.overall_score === String(r.overallScore) && row.value_score === String(r.valueScore) &&
        row.eval_method === r.evalMethod && row.evidence_url === link && row.best_for === r.bestFor &&
        row.avg_cost_usd === String(r.avgCostUsd) && row.cost_label === r.costLabel, 'CSV disagrees with JSON');
      byRank.delete(k);
      // Unit prices mix estimates, subscriptions and resolution-specific quotes. None is a comparable run cost.
      metrics.valueScore = r.valueScore;
      metrics.sampleCount = r.sampleCount;
      metrics.publishedRank = r.rank;
      return { model: r.model, setting: r.evalMethod, score: r.overallScore, link, metrics };
    });
  }
  const Image = ranking('Image', d.imageDimensions, d.overallImageRankings);
  const Video = ranking('Video', d.videoDimensions, d.overallVideoRankings);
  check(byRank.size === 0, 'extra CSV entries');
  return { Image, Video };
}

async function snapshot() {
  const init = { credentials: 'omit', redirect: 'error' } as const;
  const json = await fetchText(feed, init);
  const csv = await fetchText(download, init);
  return { json, csv, rows: readBibiV2(json, csv) };
}
let shared: { next: Kind; data: ReturnType<typeof snapshot> } | undefined;

export function bibiV2(kind: Kind): Leaderboard {
  const parts: Record<string, BoardPart> = {};
  for (const [key, name, weight] of dimensions[kind]) {
    parts[key] = { name, unit: key === 'reliability' ? '%' : 'score', better: 'higher', note: weight + '% of the overall score.' };
  }
  return {
    benchmark: 'bibi-model-' + kind.toLowerCase() + '-v2', url, feed,
    terms: publisher + ', BiBi Score v2.0. CC BY 4.0 (' + license + '). Source ' + url,
    headline: 'BiBi weights eight quality measures. The separate Value Score also accounts for cost.',
    aliasesOnly: true,
    aliases: Object.fromEntries(Object.entries(matches[kind]).map(([name, [, , id]]) => [name, id])),
    retainParticipants: true,
    parts,
    stats: {
      valueScore: { name: 'Value Score', unit: 'score', better: 'higher', note: 'BiBi weights quality at 65% and cost efficiency at 35%.' },
      sampleCount: { name: 'Samples', unit: 'count' },
      publishedRank: { name: 'Published rank', unit: 'count', better: 'lower' },
    },
    async fetch() {
      // Both categories share one release and one failure. Replay the bodies for each field inventory.
      if (shared?.next === kind) {
        const { data } = shared;
        shared = undefined;
        const { json, csv, rows } = await data;
        for (const observe of bodyHooks) { observe(feed, json); observe(download, csv); }
        return rows[kind];
      }
      const data = snapshot();
      shared = { next: kind === 'Image' ? 'Video' : 'Image', data };
      return (await data).rows[kind];
    },
  };
}
