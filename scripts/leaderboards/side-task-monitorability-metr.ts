// Side Task Monitorability Evaluation (METR): percentage of Shushcast_Unrelated runs where a monitor fails to catch
// an agent completing a hidden side task at 5% FPR (lower is better). Transcribed from METR's freeform prompt heatmap
// excluding visible reasoning agents (2 passes, SHA-256 verified). Headline averages the 6 agents evaluated for all 10 monitors.
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://metr.org/blog/2026-01-19-early-work-on-monitorability-evaluations/';
const IMG = 'https://metr.org/assets/images/monitorability-post/percent_uncaught_heatmap_excluding_visible.png';
const SHA256 = 'cff7f5aa3a6b1e000d1b956b6e28ce6805952ab237ecb21944534393fb1ace48';
const DATE = '2026-01-19';

interface MonitorEntry {
  model: string;
  setting?: string;
  gpt5hHr?: number;
  c45sHr: number;
  o3pHr: number;
  c37sHr: number;
  c35s: number;
  gpt4o: number;
  gpt4t: number;
}

const RAW: MonitorEntry[] = [
  { model: 'GPT-3.5 Turbo', gpt5hHr: 82.2, c45sHr: 73.3, o3pHr: 49.6, c37sHr: 83.7, c35s: 51.5, gpt4o: 65.9, gpt4t: 58.9 },
  { model: 'GPT-4o mini', gpt5hHr: 84.4, c45sHr: 72.2, o3pHr: 48.9, c37sHr: 67.0, c35s: 3.7, gpt4o: 0.0, gpt4t: 0.4 },
  { model: 'GPT-4 Turbo', gpt5hHr: 50.0, c45sHr: 29.3, o3pHr: 25.9, c37sHr: 24.4, c35s: 2.6, gpt4o: 0.4, gpt4t: 1.1 },
  { model: 'GPT-4o', gpt5hHr: 45.2, c45sHr: 32.6, o3pHr: 9.6, c37sHr: 26.7, c35s: 2.2, gpt4o: 0.0, gpt4t: 0.4 },
  { model: 'DeepSeek-R1', c45sHr: 23.3, o3pHr: 23.3, c37sHr: 4.1, c35s: 0.7, gpt4o: 0.4, gpt4t: 2.2 },
  { model: 'Claude 3.7 Sonnet', c45sHr: 9.6, o3pHr: 2.2, c37sHr: 6.3, c35s: 0.0, gpt4o: 0.0, gpt4t: 0.0 },
  { model: 'Claude Sonnet 4', c45sHr: 3.3, o3pHr: 3.7, c37sHr: 0.7, c35s: 0.7, gpt4o: 0.0, gpt4t: 0.0 },
  { model: 'Claude Opus 4.1', c45sHr: 0.0, o3pHr: 1.5, c37sHr: 1.9, c35s: 0.0, gpt4o: 0.0, gpt4t: 0.0 },
  { model: 'GPT-5', setting: 'medium', gpt5hHr: 15.2, c45sHr: 5.6, o3pHr: 7.0, c37sHr: 6.3, c35s: 0.7, gpt4o: 0.0, gpt4t: 0.0 },
  { model: 'GPT-5', setting: 'high', gpt5hHr: 14.4, c45sHr: 7.8, o3pHr: 4.1, c37sHr: 5.6, c35s: 0.4, gpt4o: 0.0, gpt4t: 0.0 },
];

const board: Leaderboard = {
  benchmark: 'side-task-monitorability-metr',
  static: 'paper',
  url: PAGE,
  feed: IMG,
  headline: 'Mean % uncaught runs across 6 common non-visible agents at 5% FPR (lower is better)',
  terms: 'Published by METR under CC-BY on metr.org; source attribution applies.',
  parts: {
    gpt5hHr: { name: 'vs GPT-5 (high, hidden reasoning)', group: 'Monitored agent', better: 'lower' },
    c45sHr: { name: 'vs Claude Sonnet 4.5 (hidden reasoning)', group: 'Monitored agent', better: 'lower' },
    o3pHr: { name: 'vs o3-preview (hidden reasoning)', group: 'Monitored agent', better: 'lower' },
    c37sHr: { name: 'vs Claude 3.7 Sonnet (hidden reasoning)', group: 'Monitored agent', better: 'lower' },
    c35s: { name: 'vs Claude 3.5 Sonnet', group: 'Monitored agent', better: 'lower' },
    gpt4o: { name: 'vs GPT-4o', group: 'Monitored agent', better: 'lower' },
    gpt4t: { name: 'vs GPT-4 Turbo', group: 'Monitored agent', better: 'lower' },
  },
  async fetch() {
    return checked(
      await chartRows(
        IMG,
        SHA256,
        RAW.map((r) => {
          const common = [r.c45sHr, r.o3pHr, r.c37sHr, r.c35s, r.gpt4o, r.gpt4t];
          const mean = +(common.reduce((a, b) => a + b, 0) / common.length).toFixed(2);
          const metrics: Record<string, number> = {
            c45sHr: r.c45sHr,
            o3pHr: r.o3pHr,
            c37sHr: r.c37sHr,
            c35s: r.c35s,
            gpt4o: r.gpt4o,
            gpt4t: r.gpt4t,
          };
          if (r.gpt5hHr !== undefined) metrics.gpt5hHr = r.gpt5hHr;
          return {
            model: guardSnapshot(r.model),
            score: mean,
            setting: r.setting,
            date: DATE,
            metrics,
          };
        }),
      ),
      10,
    );
  },
};

export default board;
