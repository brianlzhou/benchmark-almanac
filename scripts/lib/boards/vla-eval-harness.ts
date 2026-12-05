// Shared reader for the AllenAI VLA Evaluation Harness leaderboard JSON.
// One cached fetch serves all benchmark slices hosted on the harness.
import type { BoardPart, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

const FEED = 'https://allenai.github.io/vla-evaluation-harness/leaderboard/data.json';
const URL = 'https://allenai.github.io/vla-evaluation-harness/leaderboard/';

// Since December 2026 the harness collects each model's reported scores from many papers. For each metric it gives
// the median over those papers (the number its page shows), the count of papers, and the number from the model's own
// paper when there is one.
interface VlaMetric {
  median: number | null;
  papers?: number;
  first_party?: number | null;
  /** Each reporting paper's arXiv id and its number. */
  reports?: Record<string, number>;
}

interface VlaModel {
  name: string;
  /** The model's own paper (an arXiv id), which may not be the paper that reports a given score. */
  paper?: string | null;
  metrics: Record<string, VlaMetric | undefined>;
}

interface VlaPayload {
  generated?: string;
  benchmarks: Record<string, { name: string; metrics: string[] }>;
  models: Record<string, Record<string, VlaModel>>;
}

export interface VlaPartSpec {
  /** The metric key in the harness JSON. */
  sourceKey: string;
  /** Plain English label declared in `Leaderboard.parts`. */
  name: string;
  /** Where the old harness file kept it. The new file has one flat list of metrics, so this is only a label. */
  source: 'suite' | 'task';
}

export interface VlaBoardOptions {
  benchmark: string;
  /** Exact benchmark key inside the harness's `data.json`. */
  vlaBenchmark: string;
  headline?: string;
  /**
   * When set, uses this metric as the headline score instead of `overall`.
   * Used for boards such as Kinetix where the harness leaves `overall` empty for most entries.
   */
  headlineSuite?: string;
  /** Static mapping of metric key to source key and plain English part label. */
  partSpecs: Record<string, VlaPartSpec>;
}

let cached: Promise<VlaPayload> | null = null;

function loadPayload(): Promise<VlaPayload> {
  if (!cached) {
    cached = fetchJson<VlaPayload>(FEED);
  }
  return cached;
}

function arxivLink(ids: string[]): string | undefined {
  return ids.length === 1 && /^\d{4}\.\d{4,5}$/.test(ids[0]) ? `https://arxiv.org/abs/${ids[0]}` : undefined;
}

export function vlaEvalHarnessBoard(opts: VlaBoardOptions): Leaderboard {
  const parts: Record<string, string | BoardPart> = {};
  for (const [key, spec] of Object.entries(opts.partSpecs)) {
    parts[key] = spec.name;
  }

  return {
    benchmark: opts.benchmark,
    host: 'AllenAI VLA Evaluation Harness',
    url: URL,
    feed: FEED,
    terms: 'The AllenAI VLA Evaluation Harness publishes its benchmark leaderboard as a public JSON file in its open-source repository.',
    stats: { papers: { name: 'Papers', unit: 'count', note: 'How many papers report this score. The board gives the median over them.' } },
    ...(opts.headline ? { headline: opts.headline } : {}),
    parts,
    async fetch(): Promise<LeaderboardRow[]> {
      const payload = await loadPayload();
      const models = payload.models?.[opts.vlaBenchmark];
      if (!payload.benchmarks?.[opts.vlaBenchmark] || !models) {
        throw new Error(`VLA Evaluation Harness data has no benchmark ${opts.vlaBenchmark}`);
      }
      const value = (m: VlaMetric | undefined) => (typeof m?.median === 'number' && Number.isFinite(m.median) ? m.median : undefined);

      const rows: LeaderboardRow[] = [];
      for (const entry of Object.values(models)) {
        const head = entry.metrics[opts.headlineSuite ?? 'overall'];
        const score = value(head);
        if (score === undefined) continue;
        const model = entry.name?.trim();
        if (!model) continue;

        // the page shows the median over every paper that reports the model, and says how many there are
        const metrics: Record<string, number> = {};
        if (head?.papers) metrics.papers = head.papers;
        for (const [metricKey, spec] of Object.entries(opts.partSpecs)) {
          const val = value(entry.metrics[spec.sourceKey]);
          if (val !== undefined) metrics[metricKey] = val;
        }

        rows.push({
          model,
          score,
          // the source of the number, when one paper gives it. `entry.paper` is the model's own paper, which may not report this test.
          link: arxivLink(Object.keys(head?.reports ?? {})),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }

      // no minimum row count (the user's call on 2026-12-05): the harness file shrinks when it drops papers, and the
      // sync keeps the rows it no longer lists, marked removed. A read with no rows still fails in the sync.
      return rows;
    },
  };
}
