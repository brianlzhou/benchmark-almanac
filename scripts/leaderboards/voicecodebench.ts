// VoiceCodeBench by besimple.ai, run by Vals AI (headline TSR, task success rate) on vals.ai, read through the helper in vals-index.ts.
// Rows also carry latency (and, where the chart data has them, output tokens and the 95% interval) from the
// page's chart data, which the board's scatter can plot against latency.
import { bodyHooks } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { VALS_ALIASES, VALS_LATENCY_CHART, VALS_STATS, VALS_TERMS, valsPage, valsRows } from './vals-index.ts';

const SLUG = 'voice-code-bench';

const board: Leaderboard = {
  benchmark: 'voicecodebench',
  host: 'Vals AI',
  url: valsPage(SLUG),
  feed: `${valsPage(SLUG)} (server-rendered leaderboard table)`,
  terms: VALS_TERMS,
  stats: {
    ...VALS_STATS,
    timeEntity: { name: 'Time entity recovery', unit: '%', better: 'higher', note: 'Share of time expressions recovered in the transcript.' },
    ctem: { name: 'Canonical token and entity match (CTEM)', unit: '%', better: 'higher', note: 'Share of target entities recovered from the speech transcript.' },
    wer: { name: 'Word error rate (WER)', unit: '%', better: 'lower' },
  },
  chart: {
    ...VALS_LATENCY_CHART,
    title: 'TSR against latency',
    note: 'The Vals scatter chart with its x axis switched from Cost to Latency: mean time per task against task success rate, on a log scale.',
    y: { ...VALS_LATENCY_CHART.y, label: 'Task success rate (TSR)' },
  },
  aliases: VALS_ALIASES,
  async fetch() {
    // Reuse the server-rendered table from the shared reader, even without chart data.
    let html = '';
    const capture = (url: string, body: string) => { if (url === valsPage(SLUG)) html = body; };
    bodyHooks.push(capture);
    let rows: LeaderboardRow[];
    try {
      rows = await valsRows(SLUG, { score: 'TSR', cost: 'STT Cost / Task', tasks: { ctem: 'ctem', wer: 'wer' } });
    } finally {
      const at = bodyHooks.indexOf(capture);
      if (at >= 0) bodyHooks.splice(at, 1);
    }
    const [table, entities] = tables(html);
    const col = (label: string) => table[0].findIndex(c => c.text === label);
    const model = col('Model'), score = col('TSR'), duration = col('Latency');
    if (Math.min(model, score, duration) < 0) throw new Error('Missing Vals columns');
    const seconds = new Map<string, number>();
    for (const r of table.slice(1)) {
      const href = r[model].html.match(/href="\/models\/([^"#]+)"/)?.[1];
      if (!href) continue;
      const key = JSON.stringify(['https://www.vals.ai/models/' + href, num(r[score].text)]);
      const text = r[duration].text;
      const m = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?$/);
      if (!text || !m) continue;
      if (seconds.has(key)) throw new Error('Ambiguous Vals duration');
      seconds.set(key, 3600 * Number(m[1] ?? 0) + 60 * Number(m[2] ?? 0) + Number(m[3] ?? 0));
    }
    const time = entities?.[0].findIndex(c => c.text === 'time');
    if (time === undefined || time < 0 || entities[0][0].text !== 'Model') throw new Error('Missing time entity');
    for (const row of rows) {
      const value = seconds.get(JSON.stringify([row.link, row.score]));
      if (value !== undefined) (row.metrics ??= {}).latency ??= value;
      const hit = entities.slice(1).filter(r => r[0].text === row.model);
      const pct = hit.length === 1 ? hit[0][time].text.match(/^(\d+(?:\.\d+)?)%$/) : undefined;
      if (pct) (row.metrics ??= {}).timeEntity = Number(pct[1]);
    }
    return rows;
  },
};
export default board;
