// SWE-Milestone: coding agents evolve real software repositories continuously across milestone DAGs.
// Reads the live embedded window.SITE_DATA JSON on swe-milestone.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://swe-milestone.com/';

interface RecordEntry {
  agent_display?: string;
  agent?: string;
  model: string;
  model_display?: string;
  score: number;
  precision?: number;
  recall?: number;
  resolve?: number;
  cost?: number;
  out_tok_k?: number;
  time_h?: number;
  turns?: number;
  is_official?: boolean;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function parseModelAndSetting(r: RecordEntry): { model: string; setting?: string } {
  let id = r.model.trim();
  const display = (r.model_display ?? '').trim();
  const tags: string[] = [];

  // Extract 1M context window marker from model id or display label
  if (/\[1m\]$/i.test(id)) {
    id = id.replace(/\[1m\]$/i, '');
    tags.push('1M');
  } else if (/-1m$/i.test(id)) {
    id = id.replace(/-1m$/i, '');
    tags.push('1M');
  } else if (/\b1M\b/.test(display)) {
    tags.push('1M');
  }

  // Extract reasoning effort from display label
  const effMatch = display.match(/\b(xhigh|max|high|medium|low)\b/i);
  if (effMatch) tags.unshift(effMatch[1].toLowerCase());

  // DeepSeek V4 Pro (preview) is explicitly labeled preview on the board (maps to deepseek-v4-pro)
  if (id === 'deepseek-v4-pro' && /\(preview\)/i.test(display)) {
    return { model: 'DeepSeek V4 Pro Preview (unlisted preview)', setting: tags.length ? tags.join(', ') : undefined };
  }

  const hasPinned = /20\d{6}|20\d\d-\d\d-\d\d/.test(id);
  return {
    model: guardFrontierSnapshot(id, hasPinned),
    setting: tags.length ? [...new Set(tags)].join(', ') : undefined,
  };
}

const board: Leaderboard = {
  benchmark: 'swe-milestone',
  url: PAGE,
  feed: PAGE,
  harnesses: 'system',
  costPer: 'run',
  verified: 'official SWE-Milestone team evaluation',
  terms: 'Published publicly on swe-milestone.com with no robots.txt disallow rules and MIT-licensed repository DeepCommit-ai/SWE-Milestone.',
  stats: {
    resolve: { name: 'Full resolve rate', unit: '%', better: 'higher', note: 'Share of repositories with all milestones fully resolved.' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    timeHours: { name: 'Total runtime', unit: 'hours', better: 'lower' },
    turns: { name: 'Total turns', unit: 'count', better: 'lower' },
    outputTokensK: { name: 'Output tokens', unit: 'thousands', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const marker = 'window.SITE_DATA=';
    const idx = html.indexOf(marker);
    if (idx < 0) throw new Error('SWE-Milestone SITE_DATA missing');
    const data = jsonAt<{ records?: RecordEntry[] }>(html, idx + marker.length);
    if (!Array.isArray(data.records)) throw new Error('SWE-Milestone records array missing');

    const rows: LeaderboardRow[] = [];
    for (const r of data.records) {
      if (!r.model || !isNum(r.score)) continue;
      const { model, setting } = parseModelAndSetting(r);
      const metrics: Record<string, number> = {};
      if (isNum(r.resolve)) metrics.resolve = r.resolve;
      if (isNum(r.precision)) metrics.precision = r.precision;
      if (isNum(r.recall)) metrics.recall = r.recall;
      if (isNum(r.time_h) && r.time_h > 0) metrics.timeHours = r.time_h;
      if (isNum(r.turns) && r.turns > 0) metrics.turns = r.turns;
      if (isNum(r.out_tok_k) && r.out_tok_k > 0) metrics.outputTokensK = r.out_tok_k;

      const rawHarness = r.agent_display?.trim() || r.agent?.trim() || undefined;
      const harness = rawHarness === 'Codex CLI' ? 'Codex' : rawHarness;
      rows.push({
        model,
        score: r.score,
        setting,
        harness,
        verified: typeof r.is_official === 'boolean' ? r.is_official : undefined,
        cost: isNum(r.cost) && r.cost > 0 ? r.cost : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 20, 'SWE-Milestone');
  },
};

export default board;
