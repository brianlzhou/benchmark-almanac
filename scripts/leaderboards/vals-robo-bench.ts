// Vals Robo Bench reports estimated API cost for the entire 24-task run, explicitly labeled as run cost.
// Rows also carry latency (and, where the chart data has them, output tokens and the 95% interval) from the
// page's chart data, which the board's scatter can plot against latency.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, num } from '../lib/html.ts';
import { bodyHooks } from '../lib/util.ts';
import { VALS_ALIASES, VALS_TERMS, valsPage, valsRows, valsView } from './vals-index.ts';

const SLUG = 'robo_bench';

const board: Leaderboard = {
  benchmark: 'vals-robo-bench',
  url: valsPage(SLUG),
  feed: `${valsPage(SLUG)} (server-rendered leaderboard table)`,
  terms: VALS_TERMS,
  costPer: 'run',
  stats: {
    firstMoveSeconds: { name: 'Time to first move', unit: 'seconds', better: 'lower' },
    latency: { name: 'Latency per test', unit: 'seconds', better: 'lower' }, tasks: { name: 'Tasks in run', unit: 'count' } },
  chart: {title:'Accuracy vs. whole-run API cost',note:'Estimated API cost covers all 24 tasks, not one task.',x:{key:'cost',label:'API cost for 24-task run',unit:'$',better:'lower'},y:{key:'score',label:'Accuracy',unit:'%',better:'higher'}},
  aliases: VALS_ALIASES,
  async fetch() {
    // Collect the exact response that valsRows reads, without a second request.
    let html = '';
    const capture = (url: string, body: string) => { if (url === valsPage(SLUG)) html = body; };
    bodyHooks.push(capture);
    let rows: LeaderboardRow[];
    try {
      rows = await valsRows(SLUG, { cost: 'Est. API cost' });
    } finally {
      const at = bodyHooks.indexOf(capture);
      if (at >= 0) bodyHooks.splice(at, 1);
    }
    // Astro labels this chart measure "Time to first move". Its longer durations
    // retain hundredths that the compact table rounds to whole seconds.
    const view = html.includes('props="{&quot;benchmarkView&quot;') ? await valsView(html) : null;
    const meta = view?.metadata as { latency_label?: string } | undefined;
    const precise = new Map<string, { seconds: number; accuracy: number }>();
    if (meta?.latency_label === 'Time to first move') {
      for (const entry of Object.values(view?.tasks?.overall ?? {})) {
        const label = (entry as { label?: string }).label;
        if (!label || entry.latency == null || entry.accuracy == null) continue;
        if (precise.has(label)) throw new Error('Duplicate Robo Bench configuration');
        precise.set(label, { seconds: entry.latency, accuracy: entry.accuracy });
      }
    }
    const table = tables(html)[0];
    const col = (label: string) => table[0].findIndex(c => c.text === label);
    const time = col('Time to first move');
    const model = col('Model');
    const accuracy = col('Accuracy');
    const seconds = new Map<string, number>();
    for (const cells of table.slice(1)) {
      const match = cells[time]?.text.match(/^(?:(\d+)m)?(\d+(?:\.\d+)?)s$/);
      if (!match) continue;
      const key = JSON.stringify([cells[model].text, num(cells[accuracy].text)]);
      if (seconds.has(key)) throw new Error('Ambiguous Robo Bench time');
      seconds.set(key, 60 * Number(match[1] ?? 0) + Number(match[2]));
    }
    return rows.map(r => {
      const printed = seconds.get(JSON.stringify([r.model, r.score]));
      const detail = precise.get(r.model);
      if (detail && (Math.abs(detail.accuracy - r.score) > 0.00501 ||
        (printed !== undefined && Math.abs(detail.seconds - printed) > 0.5))) {
        throw new Error('Inconsistent Robo Bench configuration');
      }
      const firstMoveSeconds = detail?.seconds ?? printed;
      return { ...r, metrics: {
        ...r.metrics, ...(r.cost !== undefined ? { cost: r.cost } : {}), tasks: 24,
        ...(firstMoveSeconds !== undefined ? { firstMoveSeconds } : {}),
      } };
    });
  },
};
export default board;
