import { createHash } from 'node:crypto';
import { bodyHooks, fetchBytes } from '../lib/util.ts';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

const space = 'https://huggingface.co/spaces/wiltodelta/ai-image-detector-leaderboard/';
const release = '57d692ac45ae051c1856e795920ed4d72fef6a6a/data/leaderboard.json';
const feed = space + 'resolve/' + release;
const digest = '716ebfc805f3d35dfc713bf8d4b2dfb1e702a01c1c1c572bf8858cb41051ac34';

const slices = {
  camera_photo: 'Camera photos',
  ui_screenshot: 'UI screenshots',
  science_diagram: 'Science diagrams',
  scanned_document: 'Scanned documents',
};
const parts: Record<string, BoardPart> = {};
for (const [key, name] of Object.entries(slices)) {
  parts[key] = { name, group: 'Non-AI image type', unit: '%', better: 'lower',
    note: 'Percentage of the 50 images of this type that the detector flagged as AI-generated.' };
}

const stats: Record<string, BoardStat> = {
  non_ai_total: { name: 'Non-AI images', unit: 'count' },
  non_ai_fp: { name: 'False positives', unit: 'count' },
  weights_mb: { name: 'Weight size (MB)' },
  medianCpuTime: { name: 'Median CPU time', unit: 'ms', note: 'The report gives no CPU model or timing sample count.' },
};
const groups = { ai: 'all AI images', native_ai: 'native exports', arena_ai: 'transcoded arena images' };
for (const [key, label] of Object.entries(groups)) {
  const rate = (name: string, note: string): BoardStat => ({ name: name + ' (' + label + ')', unit: '%', better: 'higher', note });
  stats[key + '_total'] = { name: 'Images (' + label + ')', unit: 'count' };
  stats[key + '_tp'] = { name: 'Detections (' + label + ')', unit: 'count' };
  stats[key + '_recall_pct'] = rate('Recall', 'Percentage of AI images in this group that the detector identified as AI-generated.');
  stats[key + '_precision_pct'] = rate('Precision', 'Correct detections in this group divided by those detections plus false positives on the same 200 non-AI images.');
  stats[key + '_provider_attribution_pct'] = rate('Exact attribution', 'Correct generator matches among all AI images in this group. Detectors without attribution also score zero.');
  stats[key + '_provider_attribution_when_classified_pct'] = rate('Attribution after detection', 'Correct generator matches among the AI images the detector caught in this group.');
}

type Attribution = {
  precision_pct: number;
  provider_attribution_pct: number;
  provider_attribution_when_classified_pct: number;
  per_provider: Record<string, { count: number; detected_ai: number; exact_provider: number }>;
};
type Group = Attribution & { total: number; tp: number; recall_pct: number };
type Result = Attribution & {
  model_id: string; revision: string; license: string; median_cpu_ms: number; weights_mb: number;
  non_ai_total: number; non_ai_fp: number; non_ai_fpr_pct: number; slice_fpr_pct: Record<string, number>;
  ai_total: number; ai_tp: number; ai_recall_pct: number; native_ai: Group; arena_ai: Group;
};

function check(ok: unknown, issue: string): asserts ok {
  if (!ok) throw new Error('AI image detector results: ' + issue);
}
const count = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
// The source rounds rates to one decimal place. Check the counts but keep the published values.
const agrees = (pct: number, n: number, total: number) =>
  Number.isFinite(pct) && pct >= 0 && pct <= 100 && Math.abs(pct - 100 * n / total) <= 0.05000001;

function groupMetrics(key: keyof typeof groups, g: Group, size: number, fp: number) {
  check(g?.total === size && count(g.tp, size) && g.tp > 0, key + ' counts');
  let total = 0, detected = 0, exact = 0;
  for (const p of Object.values(g.per_provider)) {
    check(count(p.count, size) && count(p.detected_ai, p.count) && count(p.exact_provider, p.detected_ai), key + ' provider counts');
    total += p.count;
    detected += p.detected_ai;
    exact += p.exact_provider;
  }
  check(total === size && detected === g.tp, key + ' provider totals');
  check(agrees(g.recall_pct, g.tp, size) && agrees(g.precision_pct, g.tp, g.tp + fp), key + ' recall or precision');
  check(agrees(g.provider_attribution_pct, exact, size) && agrees(g.provider_attribution_when_classified_pct, exact, g.tp),
    key + ' attribution');
  return {
    [key + '_total']: g.total,
    [key + '_tp']: g.tp,
    [key + '_recall_pct']: g.recall_pct,
    [key + '_precision_pct']: g.precision_pct,
    [key + '_provider_attribution_pct']: g.provider_attribution_pct,
    [key + '_provider_attribution_when_classified_pct']: g.provider_attribution_when_classified_pct,
  };
}

export function readDetectorResults(json: string): LeaderboardRow[] {
  const data = JSON.parse(json) as { non_ai_count: number; native_ai_count: number; arena_ai_count: number; results: Result[] };
  check(data?.non_ai_count === 200 && data.native_ai_count === 125 && data.arena_ai_count === 253, 'image counts changed');
  check(Array.isArray(data.results) && data.results.length === 20, 'expected 20 detector configurations');
  const seen = new Set<string>();
  for (const r of data.results) {
    check(typeof r?.model_id === 'string' && /^[\w.-]+\/[\w.-]+(?: \+ [\w.-]+)?$/.test(r.model_id) &&
      !seen.has(r.model_id), 'missing or duplicate detector');
    seen.add(r.model_id);
    const adapter = r.model_id.includes(' + ');
    check(typeof r.revision === 'string' && (adapter ? /^[a-f0-9]{10}\+[a-f0-9]{10}$/ : /^(?:[a-f0-9]{10}|[a-f0-9]{40})$/).test(r.revision),
      'invalid detector revision');
    check(typeof r.license === 'string' && r.license.trim(), 'missing detector license');
    check([r.weights_mb, r.median_cpu_ms].every(n => Number.isFinite(n) && n > 0), 'invalid weight size or CPU time');
    check(r.non_ai_total === data.non_ai_count && count(r.non_ai_fp, r.non_ai_total) &&
      r.non_ai_fpr_pct === r.non_ai_fp / 2, 'false positive rate or count');
    const rates = Object.keys(slices).map(key => r.slice_fpr_pct[key]);
    check(rates.every(n => count(n, 100) && n % 2 === 0) && rates.reduce((a, b) => a + b) === 2 * r.non_ai_fp &&
      Object.keys(r.slice_fpr_pct).length === rates.length, 'false positives by image type');
    check(r.ai_tp === r.native_ai?.tp + r.arena_ai?.tp, 'inconsistent detection counts');
  }
  // The Space's app.js sorts ties by recall. The JSON array starts with the publisher's own detector.
  return data.results.sort((a, b) => a.non_ai_fpr_pct - b.non_ai_fpr_pct || b.ai_recall_pct - a.ai_recall_pct).map(r => ({
    model: r.model_id, setting: r.revision, score: r.non_ai_fpr_pct,
    // The Space describes the full comparison as open weights. Repository updates do not date the runs.
    open: true, license: r.license, preserveSourceNumbers: true,
    metrics: {
      ...r.slice_fpr_pct, non_ai_total: r.non_ai_total, non_ai_fp: r.non_ai_fp,
      ...groupMetrics('ai', { ...r, total: r.ai_total, tp: r.ai_tp, recall_pct: r.ai_recall_pct }, 378, r.non_ai_fp),
      ...groupMetrics('native_ai', r.native_ai, data.native_ai_count, r.non_ai_fp),
      ...groupMetrics('arena_ai', r.arena_ai, data.arena_ai_count, r.non_ai_fp),
      weights_mb: r.weights_mb, medianCpuTime: r.median_cpu_ms,
    },
  }));
}

export default {
  benchmark: 'ai-image-detector-false-positives',
  url: space + 'blob/' + release, feed, static: 'paper',
  terms: 'Victor Kuznetsov publishes the aggregate results under Apache 2.0. The third-party images have separate terms.',
  headline: 'Lower false positive rates on 200 non-AI images rank first. The publisher breaks ties by higher recall on 378 AI images.',
  parts, stats,
  async fetch() {
    // The provider tables use this same snapshot. Review both together before changing the pin.
    const bytes = new Uint8Array(await fetchBytes(feed, { credentials: 'omit' }));
    check(createHash('sha256').update(bytes).digest('hex') === digest, 'pinned aggregate changed');
    const json = new TextDecoder().decode(bytes);
    for (const hook of bodyHooks) hook(feed, json);
    return readDetectorResults(json);
  },
} satisfies Leaderboard;
