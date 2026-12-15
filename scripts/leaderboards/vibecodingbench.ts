// VibeCodingBench: 180 full-stack production software engineering tasks scored on functional correctness,
// visual polish, code quality, security, cost, and speed. Reads the embedded leaderboard array on benchmark.altllm.ai.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://benchmark.altllm.ai/';

interface Entry {
  modelName: string;
  tasksCompleted?: number;
  passedTasks?: number;
  avgScore: number;
  avgFunctional?: number;
  avgVisual?: number;
  avgQuality?: number;
  avgSecurity?: number;
  avgCost?: number;
  avgSpeed?: number;
  totalTokens?: number;
  totalCostUSD?: number;
  avgTimeMs?: number;
  lastUpdated?: string;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const board: Leaderboard = {
  benchmark: 'vibecodingbench',
  url: PAGE,
  feed: `${PAGE} (embedded leaderboard in Vite bundle)`,
  costPer: 'run',
  terms: 'Published publicly on benchmark.altllm.ai with no robots.txt restrictions alongside alt-research/vibe-coding-benchmark-public.',
  stats: {
    passRate: { name: 'Pass rate', unit: '%', better: 'higher', note: 'Share of 180 tasks passing all checks.' },
    functional: { name: 'Functional score', unit: 'score', better: 'higher' },
    visual: { name: 'Visual polish', unit: 'score', better: 'higher' },
    quality: { name: 'Code quality', unit: 'score', better: 'higher' },
    security: { name: 'Security score', unit: 'score', better: 'higher' },
    costScore: { name: 'Cost efficiency score', unit: 'score', better: 'higher' },
    speedScore: { name: 'Speed score', unit: 'score', better: 'higher' },
    avgTimeMs: { name: 'Average time per task', unit: 'ms', better: 'lower' },
    totalTokens: { name: 'Total tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scriptMatch = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/);
    if (!scriptMatch) throw new Error('VibeCodingBench main JS bundle path missing');
    const js = await fetchText(new URL(scriptMatch[1], PAGE).href);

    const anchor = js.search(/=\{leaderboard:([A-Za-z_$][\w$]*)\}/);
    if (anchor < 0) throw new Error('VibeCodingBench leaderboard object anchor missing');
    const varName = js.slice(anchor).match(/=\{leaderboard:([A-Za-z_$][\w$]*)\}/)![1];
    const start = js.lastIndexOf(`${varName}=[`, anchor);
    if (start < 0) throw new Error('VibeCodingBench leaderboard array declaration missing');
    // Normalize Vite-minified JS array literal (unquoted keys and leading-dot decimals like .21) without executing JS
    let depth = 0;
    let quoted = false;
    let end = start + varName.length + 1;
    for (let i = end; i < js.length; i++) {
      const c = js[i];
      if (quoted) {
        if (c === '\\') i++;
        else if (c === '"') quoted = false;
        continue;
      }
      if (c === '"') quoted = true;
      else if (c === '[' || c === '{') depth++;
      else if (c === ']' || c === '}') {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    const rawArr = js
      .slice(start + varName.length + 1, end)
      .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
      .replace(/([:,\[]\s*)\.(\d)/g, '$10.$2')
      .replace(/,(\s*[}\]])/g, '$1');
    const items = JSON.parse(rawArr) as Entry[];
    if (!Array.isArray(items)) throw new Error('VibeCodingBench leaderboard array invalid');

    const rows: LeaderboardRow[] = [];
    for (const r of items) {
      if (!r.modelName || !isNum(r.avgScore)) continue;
      const metrics: Record<string, number> = {};
      if (isNum(r.passedTasks) && isNum(r.tasksCompleted) && r.tasksCompleted > 0) {
        metrics.passRate = (r.passedTasks / r.tasksCompleted) * 100;
      }
      if (isNum(r.avgFunctional)) metrics.functional = r.avgFunctional;
      if (isNum(r.avgVisual)) metrics.visual = r.avgVisual;
      if (isNum(r.avgQuality)) metrics.quality = r.avgQuality;
      if (isNum(r.avgSecurity)) metrics.security = r.avgSecurity;
      if (isNum(r.avgCost)) metrics.costScore = r.avgCost;
      if (isNum(r.avgSpeed)) metrics.speedScore = r.avgSpeed;
      if (isNum(r.avgTimeMs) && r.avgTimeMs > 0) metrics.avgTimeMs = r.avgTimeMs;
      if (isNum(r.totalTokens) && r.totalTokens > 0) metrics.totalTokens = r.totalTokens;

      const dateRaw = r.lastUpdated?.slice(0, 10);
      const date = dateRaw && /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : undefined;

      rows.push({
        model: guardFrontierSnapshot(r.modelName),
        score: r.avgScore,
        date,
        cost: isNum(r.totalCostUSD) && r.totalCostUSD > 0 ? r.totalCostUSD : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 10, 'VibeCodingBench');
  },
};

export default board;
