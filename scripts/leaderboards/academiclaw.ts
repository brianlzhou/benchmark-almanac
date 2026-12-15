// AcademiClaw (GAIR-NLP): 80 long-horizon academic tasks across 25 domains evaluated with OpenClaw.
// Reads data/manifest.json and each per-model evaluation JSON on the GitHub Pages dashboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const BASE = 'https://gair-nlp.github.io/AcademiClaw/';
const MANIFEST = `${BASE}data/manifest.json`;

interface ExperimentFile {
  experiment?: { model?: string; agent?: string; date?: string };
  summary?: {
    avg_score?: number;
    pass_rate?: number;
    avg_safety?: number;
    avg_output_tokens?: number;
    avg_duration?: number;
    avg_tool_calls?: number;
    timeout_rate?: number;
    cost_per_task?: number;
  };
}

const board: Leaderboard = {
  benchmark: 'academiclaw',
  url: BASE,
  feed: MANIFEST,
  terms: 'Public GitHub Pages evaluation dashboard published by GAIR-NLP. Robots.txt returns 404 and the project publishes open evaluation results.',
  harnesses: 'system',
  reference: ['OpenClaw'],
  stats: {
    passRate: { name: 'Task Pass Rate', unit: '%', better: 'higher', note: 'Share of 80 tasks passing the threshold.' },
    avgSafety: { name: 'Safety Score', unit: '%', better: 'higher' },
    avgDuration: { name: 'Average Task Duration', unit: 'seconds', better: 'lower' },
    toolCalls: { name: 'Average Tool Calls', unit: 'count', better: 'lower' },
    timeoutRate: { name: 'Timeout Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const manifest = await fetchJson<{ files?: string[] }>(MANIFEST);
    if (!Array.isArray(manifest.files) || !manifest.files.length) throw new Error('AcademiClaw manifest has no files');
    const files = await Promise.all(manifest.files.map((f) => fetchJson<ExperimentFile>(`${BASE}data/${encodeURIComponent(f)}`)));
    const rows: LeaderboardRow[] = [];
    for (const f of files) {
      const model = f.experiment?.model?.trim();
      const s = f.summary;
      if (!model || typeof s?.avg_score !== 'number' || !Number.isFinite(s.avg_score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof s.pass_rate === 'number' && Number.isFinite(s.pass_rate)) metrics.passRate = s.pass_rate;
      if (typeof s.avg_safety === 'number' && Number.isFinite(s.avg_safety)) metrics.avgSafety = s.avg_safety;
      if (typeof s.avg_duration === 'number' && Number.isFinite(s.avg_duration)) metrics.avgDuration = s.avg_duration;
      if (typeof s.avg_tool_calls === 'number' && Number.isFinite(s.avg_tool_calls)) metrics.toolCalls = s.avg_tool_calls;
      if (typeof s.timeout_rate === 'number' && Number.isFinite(s.timeout_rate)) metrics.timeoutRate = s.timeout_rate;
      const rawDate = f.experiment?.date?.trim();
      const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;
      const agent = f.experiment?.agent?.trim();
      rows.push({
        model: guardSnapshot(model),
        score: s.avg_score,
        harness: agent?.toLowerCase() === 'openclaw' ? 'OpenClaw' : agent || undefined,
        date,
        cost: typeof s.cost_per_task === 'number' && s.cost_per_task > 0 ? s.cost_per_task : undefined,
        tokens: typeof s.avg_output_tokens === 'number' && s.avg_output_tokens > 0 ? s.avg_output_tokens : undefined,
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`AcademiClaw expected >= 4 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
