// Handshake's current table explicitly identifies ATLAS-Finance v1.1.0.
// The table labels the three-attempt success rate pass@3.
// Read unrounded token counts from uploadedResults.results in __NEXT_DATA__, not the formatted HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
const URL = 'https://joinhandshake.com/research/benchmarks/atlas-finance/';
interface UploadedRow {
  model?: string;
  reasoningEffort?: string;
  metrics?: Record<string, number>;
}
const board: Leaderboard = {
  benchmark: 'atlas-finance-1-1', url: URL, feed: `${URL} (__NEXT_DATA__ uploadedResults.results)`,
  terms: 'Handshake terms restrict automated extraction, and the almanac credits Handshake AI Research and links the source.',
  stats: {
    ciMargin: { name: '95% confidence interval margin', unit: 'score' }, passAt3: { name: 'pass@3', unit: '%', better: 'higher' },
    rubricScore: { name: 'Rubric score', unit: '%', better: 'higher' }, latency: { name: 'Time per task', unit: 'seconds', better: 'lower' }, inputTokens: { name: 'Input tokens', unit: 'tokens' },
  },
  chart: { title: 'Pass rate versus cost per attempt', x: { key: 'cost', label: 'Cost per attempt', unit: '$', better: 'lower' }, y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' } },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const payload = html.match(/<script\b[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!payload) throw new Error('Handshake Next payload missing');
    const pageProps = JSON.parse(payload).props.pageProps;
    const results = pageProps?.uploadedResults?.results as { version?: string; rows?: UploadedRow[] } | undefined;
    if (results?.version !== 'v1.1.0' || !Array.isArray(results.rows) || !results.rows.length) {
      throw new Error('ATLAS-Finance v1.1.0 results missing');
    }
    const rows: LeaderboardRow[] = results.rows.map((r) => {
      const m = r.metrics ?? {};
      const model = r.model?.trim() ?? '';
      const score = m.pass_percent ?? m.pass_rate_percent;
      const ciMargin = m.pass_95_ci;
      const passAt3 = m.pass_at_3_percent ?? m.pass_rate_at_3_percent;
      const rubricScore = m.rubric_score_percent;
      const cost = m.cost_usd_per_task;
      const minutes = m.avg_rollout_time_minutes;
      const inputTokens = m.input_tokens_per_task;
      const tokens = m.output_tokens_per_task ?? m.output_tokens_per_attempt;
      if (!model || ![score, ciMargin, passAt3, rubricScore, cost, minutes, inputTokens, tokens].every((v) => typeof v === 'number' && Number.isFinite(v))) {
        throw new Error(`Invalid ATLAS-Finance v1.1.0 row for ${model}`);
      }
      return {
        model,
        setting: r.reasoningEffort?.trim().toLowerCase() || undefined,
        harness: 'OpenCode',
        score,
        cost,
        tokens,
        low: Number(Math.max(0, score - ciMargin).toFixed(2)),
        high: Number((score + ciMargin).toFixed(2)),
        metrics: { ciMargin, passAt3, rubricScore, latency: minutes * 60, inputTokens },
      };
    });
    if (!rows.length) throw new Error('ATLAS-Finance rows missing');
    return rows;
  },
};
export default board;
