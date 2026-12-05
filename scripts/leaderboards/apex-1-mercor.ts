// APEX-1: Mercor embeds its complete board in the Next.js page's leaderboardData.
// Preserve every Mean Score model/harness configuration, on the current 400-task extended evaluation.
// The source supplies confidence half-widths and, for some runs, sample counts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { readLiveOrArchived } from '../lib/wayback.ts';
const PAGE = 'https://www.mercor.com/apex/apex-v1-leaderboard/';
interface Run {
  model_name: string; effort?: string; descriptors?: string[];
  score: Record<string, Record<string, number>>;
  error?: Record<string, Record<string, number>>;
  n_samples?: number;
}
const board: Leaderboard = {
  benchmark: 'apex-1-mercor', url: PAGE, feed: `${PAGE} (__NEXT_DATA__.props.pageProps.leaderboardData)`,
  terms: 'Mercor terms forbid scraping; Benchmark Almanac credits and links Mercor as the source of these benchmark results.',
  stats: {
    samples: { name: 'Samples', unit: 'count' },
    passAt1: { name: 'Pass@1', unit: '%', better: 'higher' },
    passAt1Error: { name: 'Pass@1 confidence half-width', unit: '%' },
  },
  async fetch() {
    const html = await readLiveOrArchived(board, PAGE);
    const payload = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!payload) throw new Error('Mercor Next.js payload missing');
    const data = JSON.parse(payload).props.pageProps;
    if (data.benchmark?.benchmarkId !== 'apex-v1') throw new Error('Unexpected Mercor benchmark');
    const rows: LeaderboardRow[] = [];
    for (const r of data.leaderboardData as Run[]) {
      for (const [harness, score] of Object.entries(r.score?.['mean-score'] ?? {})) {
        if (!Number.isFinite(score)) continue;
        const metrics: Record<string, number> = {};
        const ci = r.error?.['mean-score']?.[harness];
        if (typeof ci === 'number') metrics.ci95 = ci;
        if (typeof r.n_samples === 'number') metrics.samples = r.n_samples;
        const pass = r.score['pass-1']?.[harness], passError = r.error?.['pass-1']?.[harness];
        if (typeof pass === 'number') metrics.passAt1 = pass;
        if (typeof passError === 'number') metrics.passAt1Error = passError;
        const setting = [r.effort, ...(r.descriptors ?? [])].filter(Boolean).join(', ') || undefined;
        rows.push({ model: r.model_name, score, setting, harness, metrics,
          low: ci === undefined ? undefined : score - ci, high: ci === undefined ? undefined : score + ci });
      }
    }
    if (!rows.length) throw new Error('Mercor APEX-1 board has no Mean Score rows');
    return rows;
  },
};
export default board;
