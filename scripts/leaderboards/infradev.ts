import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdTables, ghRaw } from './big-bench-extra-hard.ts';
const feed = ghRaw('Tencent-Hunyuan/InfraDev', 'docs/LEADERBOARD.md');

// The almanac saved Tests passed on Dec 9. The public Markdown now reports
// resolved tasks instead. Keep the last six observations only with their
// original model, harness, headline, cost and tokens. The other columns
// bind the match to docs/LEADERBOARD.md at cff62eaa. Never copy by order.
const historical = new Map<string, number>([
  ['GPT-6 Sol|xhigh|Codex|44.4% (16/36)|$5.37|44m|20.9M', 80.5],
  ['HY4 preview|high|OpenCode|41.7% (15/36)|$2.09|1h 58m|31.8M', 84.8],
  ['GPT-5.6 Sol|xhigh|Codex|33.3% (12/36)|$17.98|1h 14m|24.7M', 78.9],
  ['DeepSeek V4 Pro|max|OpenCode|33.3% (12/36)|$1.89|1h 34m|41.8M', 74.8],
  ['Kimi K3|max|OpenCode|33.3% (12/36)|$13.48|2h 16m|33.6M', 76],
  ['GLM-5.3|max|OpenCode|30.6% (11/36)|$13.89|2h 17m|48.8M', 78.1],
]);

const board: Leaderboard = {
  benchmark: 'infradev', url: 'https://tencent-hunyuan.github.io/InfraDev/', feed,
  terms: 'Official public results from the Apache-2.0 InfraDev repository, credited to Tencent Hy.',
  headline: 'One run per task. A task counts as resolved when the patch passes every test node the reference patch passes. Cost, time and tokens average runs that recorded each value.',
  stats: {
    passed: { name: 'Tests passed (Dec 9, 2026)', unit: '%', better: 'higher',
      note: 'The almanac recorded this separate measure on December 9, 2026. The current table omits it.' },
    avgTime: { name: 'Mean time per run', unit: 'minutes', better: 'lower' },
    avgTokens: { name: 'Mean tokens per run', unit: 'tokens', better: 'lower',
      note: 'The source does not distinguish input tokens from output tokens.' },
    resolved: { name: 'Resolved tasks', unit: 'count', better: 'higher' },
    tasks: { name: 'Tasks', unit: 'count' },
  },
  aliases: { 'HY4 preview': 'tencent-hy4-preview' },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(feed);
    const tables = mdTables(md).filter(t => t.head.includes('% Resolved'));
    const header = 'Model|Effort|Harness|% Resolved|Avg cost|Avg time|Avg tokens';
    if (tables.length !== 1 || tables[0].head.join('|') !== header ||
        !md.includes('One run per model and task') || !md.includes('Cost, time and tokens average the runs that recorded them.')) {
      throw Error('Review InfraDev columns and scoring rules');
    }
    const seen = new Set<string>();
    const prior = new Set(historical.keys());
    const rows = tables[0].rows.map(r => {
      const [model, setting, harness, result, price, elapsed, volume] = r;
      const key = [model, setting, harness].join('|');
      const rate = /^(\d+(?:\.\d+)?)% \((\d+)\/(\d+)\)$/.exec(result);
      const duration = /^(?:(\d+)h )?(\d+)m$/.exec(elapsed);
      const tokens = /^(\d+(?:\.\d+)?)M$/.exec(volume);
      if (r.length !== 7 || !model || !setting || !harness || seen.has(key) || !rate || !duration || !tokens ||
        !/^\$\d+\.\d\d$/.test(price) || !Number.isFinite(Number(price.slice(1)))) throw Error('Invalid InfraDev row');
      const score = Number(rate[1]), resolved = Number(rate[2]), tasks = Number(rate[3]);
      const avgTime = Number(duration[1] ?? 0) * 60 + Number(duration[2]);
      const avgTokens = Number(tokens[1]) * 1e6;
      if (tasks !== 36 || resolved > tasks || Math.round(1000 * resolved / tasks) / 10 !== score ||
          Number(duration[2]) >= 60 || !(avgTime > 0 && avgTime <= 150) ||
          !Number.isSafeInteger(avgTokens) || avgTokens <= 0) throw Error('Review InfraDev units or task count');
      const fingerprint = r.join('|');
      const passed = historical.get(fingerprint);
      prior.delete(fingerprint);
      seen.add(key);
      return { model, setting, harness, score, cost: Number(price.slice(1)),
        metrics: { ...(passed === undefined ? {} : { passed }), avgTime, avgTokens, resolved, tasks } };
    });
    if (prior.size || rows.length < 8) throw Error('InfraDev historical rows changed. Review the Dec 9 supplement.');
    return rows;
  },
};
export default board;
