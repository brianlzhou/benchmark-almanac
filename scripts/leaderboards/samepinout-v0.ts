// SamePinout v0 (Shimmer Huang, Goshimmer Lab): tests whether models know if two electronic components share a pinout.
// Reads results/scores.json from the Hugging Face dataset repository.
// Headline is closed-book judgement accuracy (%); open-book scores and sub-metrics are stored in parts/stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/shimmerhuang/same-pinout';
const FEED = `${PAGE}/raw/main/results/scores.json`;

interface Column {
  model: string;
  setting: 'closed' | 'open';
  channel?: string;
  n: number;
  complete: boolean;
  valid: boolean;
  void: boolean;
  judge_acc: number;
  diff_precision?: number;
  diff_recall?: number;
  full_correct: number;
  a_set_f1?: number;
  format_fail: number;
  truncated?: number;
  last_called_at?: string;
}

const fraction = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;

const CHANNEL_LABEL: Record<string, string> = {
  api: 'Direct API',
  claude_cli: 'Claude CLI',
  codex_cli: 'Codex CLI',
};

const board: Leaderboard = {
  benchmark: 'samepinout-v0',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by Shimmer Huang (Goshimmer Lab) on Hugging Face; source attribution and dataset terms apply.',
  aliases: {
    'meta-llama/llama-3.2-3b-instruct': 'llama-3-2-3b',
  },
  verified: 'valid run with format failure rate <= 20%',
  headline: 'The headline ranks closed-book judgment accuracy on 201 questions. The authors void runs above 20% format failures and score open-book runs separately.',
  parts: {
    openJudgeAcc: { name: 'Open-book judgment accuracy', group: 'Setting', unit: '%' },
    openFullCorrect: { name: 'Open-book whole-question correct', group: 'Setting', unit: '%' },
  },
  stats: {
    fullCorrect: { name: 'Whole-question correct', unit: '%', better: 'higher' },
    pinSetF1: { name: 'Pin-set F1', unit: '%', better: 'higher' },
    diffPrecision: { name: 'Precision (different)', unit: '%', better: 'higher' },
    diffRecall: { name: 'Recall (different)', unit: '%', better: 'higher' },
    formatFail: { name: 'Format failure rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ columns: Column[]; experiment_void: boolean; scored_questions: number }>(FEED);
    if (data.experiment_void !== false || data.scored_questions !== 201 || !Array.isArray(data.columns))
      throw new Error('SamePinout experiment or question set changed');
    const openByKey = new Map<string, Column>();
    const key = (c: Column) => JSON.stringify([c.model, c.channel]);
    const seen = new Set<string>();
    for (const c of data.columns) {
      if (!c.model || !['open', 'closed'].includes(c.setting) || typeof c.complete !== 'boolean')
        throw new Error('Invalid SamePinout column');
      const id = c.setting + key(c);
      if (seen.has(id)) throw new Error('Duplicate SamePinout run');
      seen.add(id);
      if (!c.complete) continue;
      // Check the full-precision fraction before rounding it to a displayed percentage.
      if (c.n !== data.scored_questions || !fraction(c.format_fail) ||
          c.valid !== (c.format_fail <= 0.2) || c.void !== !c.valid)
        throw new Error('SamePinout run validity changed');
      if (!fraction(c.judge_acc) || !fraction(c.full_correct))
        throw new Error('Invalid SamePinout score');
      if (c.setting === 'open' && c.valid) openByKey.set(key(c), c);
    }
    if (!openByKey.size || !data.columns.some(c => c.setting === 'closed' && c.complete && c.valid))
      throw new Error('SamePinout lost all eligible runs for a setting');
    const rows: LeaderboardRow[] = [];
    for (const c of data.columns) {
      if (c.setting !== 'closed' || !c.complete) continue;
      const open = openByKey.get(key(c));
      openByKey.delete(key(c));
      const metrics: Record<string, number> = {};
      const pct = (v: number | undefined) => (typeof v === 'number' && Number.isFinite(v) ? +(v * 100).toFixed(2) : undefined);
      const set = (k: string, v: number | undefined) => { if (v !== undefined) metrics[k] = v; };
      set('fullCorrect', pct(c.full_correct));
      set('pinSetF1', pct(c.a_set_f1));
      set('diffPrecision', pct(c.diff_precision));
      set('diffRecall', pct(c.diff_recall));
      set('formatFail', pct(c.format_fail));
      if (open) {
        set('openJudgeAcc', pct(open.judge_acc));
        set('openFullCorrect', pct(open.full_correct));
      }
      const ch = c.channel ? CHANNEL_LABEL[c.channel] ?? c.channel : undefined;
      rows.push({
        model: c.model,
        score: +(c.judge_acc * 100).toFixed(2),
        setting: ['closed-book', ch, c.valid === false ? 'void (>20% format fail)' : ''].filter(Boolean).join(', '),
        verified: c.valid,
        date: c.last_called_at?.slice(0, 10),
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    if (openByKey.size) throw new Error('SamePinout has an unpaired open-book run');
    return checked(rows, 15);
  },
};

export default board;
