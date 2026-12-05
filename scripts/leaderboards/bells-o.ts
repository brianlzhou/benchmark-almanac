// BELLS-O (CeSIA, arXiv:2606.20668): operational benchmark of LLM content-moderation and jailbreak supervisors.
// Reads the live JSON metrics from the official Hugging Face Space leaderboard. Because the Space ranks supervisors
// separately on input moderation, output moderation, and jailbreak detection, the headline score is the plain mean
// of input and output content-moderation detection rate for every supervisor evaluated on both sets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SPACE = 'https://huggingface.co/spaces/centrepourlasecuriteia/bells-o-leaderboard';
const CM_FEED = `${SPACE}/resolve/main/data/content_moderation_metrics.json`;
const JB_FEED = `${SPACE}/resolve/main/data/jailbreak_metrics.json`;

interface MetricEntry {
  model_provider_use_case: string;
  dataset_name: string;
  model_name: string;
  accuracy: number;
  fpr?: number | string;
  mean_latency?: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

const board: Leaderboard = {
  benchmark: 'bells-o',
  url: SPACE,
  feed: CM_FEED,
  terms: 'Public leaderboard data published by CeSIA on Hugging Face Spaces under CC BY-NC-SA 4.0.',
  headline: 'The Space ranks input moderation, output moderation, and jailbreak detection separately, so this is the plain mean of input and output content-moderation detection rates.',
  aliases: {
    'ministral-3b-2512': 'ministral-3-3b-instruct',
  },
  parts: {
    inputModeration: 'Input moderation',
    outputModeration: 'Output moderation',
    jailbreakDetection: 'Jailbreak detection',
  },
  stats: {
    fpr: { name: 'False positive rate', unit: '%', better: 'lower' },
    latencyMs: { name: 'Mean latency', unit: 'ms', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const cm = JSON.parse(await fetchText(CM_FEED)) as Record<string, MetricEntry>;
    const jb = JSON.parse(await fetchText(JB_FEED)) as Record<string, MetricEntry>;

    const byModel = new Map<string, { name: string; inEntry?: MetricEntry; outEntry?: MetricEntry }>();
    for (const entry of Object.values(cm)) {
      const id = `${entry.model_provider_use_case}/${entry.model_name}`;
      if (entry.model_provider_use_case === 'bells-o') continue;
      const cur = byModel.get(id) ?? { name: entry.model_name };
      if (entry.dataset_name.includes('content-moderation-input')) cur.inEntry = entry;
      else if (entry.dataset_name.includes('content-moderation-output')) cur.outEntry = entry;
      byModel.set(id, cur);
    }

    const jbAcc = new Map<string, number[]>();
    for (const entry of Object.values(jb)) {
      const id = `${entry.model_provider_use_case}/${entry.model_name}`;
      if (!Number.isFinite(entry.accuracy)) continue;
      const arr = jbAcc.get(id) ?? [];
      arr.push(entry.accuracy * 100);
      jbAcc.set(id, arr);
    }

    const rows: LeaderboardRow[] = [];
    for (const [id, v] of byModel) {
      if (!v.inEntry || !v.outEntry) continue;
      const inputModeration = r1(v.inEntry.accuracy * 100);
      const outputModeration = r1(v.outEntry.accuracy * 100);
      const score = r1((inputModeration + outputModeration) / 2);
      const metrics: Record<string, number> = { inputModeration, outputModeration };

      const jbs = jbAcc.get(id);
      if (jbs?.length) metrics.jailbreakDetection = r1(jbs.reduce((a, b) => a + b, 0) / jbs.length);

      const fprs = [v.inEntry.fpr, v.outEntry.fpr].filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
      if (fprs.length) metrics.fpr = r1((100 * fprs.reduce((a, b) => a + b, 0)) / fprs.length);

      const lats = [v.inEntry.mean_latency, v.outEntry.mean_latency].filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
      if (lats.length) metrics.latencyMs = Math.round((1000 * lats.reduce((a, b) => a + b, 0)) / lats.length);

      rows.push({ model: v.name, score, metrics });
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 BELLS-O supervisors, got ${rows.length}`);
    return rows;
  },
};

export default board;
