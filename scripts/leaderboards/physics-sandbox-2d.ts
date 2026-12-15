import type { Leaderboard } from './types.ts';
import { fetchJson, key } from '../lib/util.ts';

const url = 'https://benchmarks.zzz.link/physics-sandbox-2d/2026-12-13';
const feed = 'https://benchmarks.zzz.link/results/2026-12-13/physics-sandbox-2d/results.json';
const task = '79ab537f32502f5361d27c7ba9caf989c5838bca18e95daa20e1216ca861cd37';
const harnesses: Record<string, string> = { codex: 'Codex', claude: 'Claude Code', antigravity: 'Antigravity', deepseek: 'DeepSeek Harness' };
interface Run {
  taskHash: string; skillCount: number; provider: string; model: string; name: string; harness: string; harnessName: string;
  actualModels: { model: string }[]; status: string; reasoning: string; executionSeconds: number; totalSeconds: number;
  recordedRun: { executionStartedAt: string; completedAt: string };
  cost: { completeTotalUsd: string | null; pricedSubtotalUsd: string; partial: boolean; provisional: boolean };
  tokens: { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number };
  appUrl: string;
}
const board: Leaderboard = {
  benchmark: 'physics-sandbox-2d', url, feed, harnesses: 'system',
  terms: 'ZZZ allows this path in robots.txt and links a public JSON download. The results state no separate data license.',
  headline: 'ZZZ ranks runs by execution time. Minutes equal the reported seconds divided by 60. The clock excludes setup, checks and publication.',
  stats: {
    executionSeconds: { name: 'Execution time', unit: 'seconds', better: 'lower' },
    totalSeconds: { name: 'Total time', unit: 'seconds', better: 'lower' },
    inputTokens: { name: 'Input tokens', unit: 'tokens' },
    cacheRead: { name: 'Cache read', unit: 'tokens' },
    cacheWrite: { name: 'Cache write', unit: 'tokens' },
    partialUsd: { name: 'Incomplete cost estimate', unit: 'usd', note: 'This subtotal covers only the tokens the harness reported.' },
  },
  exactMetrics: ['executionSeconds', 'totalSeconds', 'inputTokens', 'cacheRead', 'cacheWrite', 'partialUsd'],
  async fetch() {
    const data = await fetchJson<{name: string; archiveDate: string; results: Run[]}>(feed);
    if (data.name !== 'physics-sandbox-2d' || data.archiveDate !== '2026-12-13' || data.results.length < 12)
      throw new Error('Wrong ZZZ archive');
    const seen = new Set<string>();
    const names = new Set<string>();
    return data.results.map(r => {
      const { executionSeconds: execution, totalSeconds: total, cost, appUrl, harnessName: harness } = r;
      const { inputTokens, outputTokens, cacheReadTokens: cacheRead, cacheWriteTokens: cacheWrite } = r.tokens;
      const expectedLink = 'https://benchmarks.zzz.link/benchmark/2026-12-13/physics-sandbox-2d/' + [r.provider, r.model, r.harness].join('/') + '/';
      const actual = r.actualModels[0]?.model.split('/').at(-1);
      const started = Date.parse(r.recordedRun.executionStartedAt), ended = Date.parse(r.recordedRun.completedAt);
      if (r.taskHash !== task || r.skillCount !== 0 || !Object.hasOwn(harnesses, r.harness) || harnesses[r.harness] !== harness ||
          !r.name || ![r.provider, r.model, r.harness].every(s => /^[a-z0-9][a-z0-9.-]*$/.test(s)) || !actual || r.actualModels.length !== 1 || key(actual) !== key(r.name) ||
          ![r.model, 'claude-' + r.model].includes(actual) || appUrl !== expectedLink || seen.has(appUrl) || names.has(key(r.name)) ||
          !['complete', 'recovered'].includes(r.status) || !['Max', 'Medium'].includes(r.reasoning))
        throw new Error('Bad ZZZ identity, task or condition');
      if (![execution, total, started, ended].every(Number.isFinite) || execution <= 0 || execution > total ||
          Math.abs(ended - started - total * 1000) > 10 || ![inputTokens, outputTokens, cacheRead, cacheWrite].every(n => Number.isSafeInteger(n) && n >= 0))
        throw new Error('Bad ZZZ time or token usage');
      if (typeof cost.pricedSubtotalUsd !== 'string' || !/^\d+(?:\.\d+)?$/.test(cost.pricedSubtotalUsd) ||
          !Number.isFinite(Number(cost.pricedSubtotalUsd)) || typeof cost.partial !== 'boolean' ||
          (cost.partial ? cost.completeTotalUsd !== null : (cost.completeTotalUsd !== cost.pricedSubtotalUsd || cost.provisional)))
        throw new Error('Bad ZZZ cost');
      seen.add(appUrl);
      names.add(key(r.name));
      const metrics: Record<string, number> = { executionSeconds: execution, totalSeconds: total, inputTokens, cacheRead, cacheWrite };
      if (cost.partial) metrics.partialUsd = Number(cost.pricedSubtotalUsd);
      return {
        model: r.name, harness, setting: r.reasoning + (r.status === 'recovered' ? ', recovered' : ''),
        score: execution / 60, metrics, tokens: outputTokens, date: new Date(started).toISOString().slice(0, 10),
        link: appUrl, ...(cost.partial ? {} : { cost: Number(cost.completeTotalUsd) }),
      };
    });
  },
};
export default board;
