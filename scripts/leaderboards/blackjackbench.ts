// BlackjackBench: optimal hit, stand, double, or split decision quality across all 550 initial blackjack states.
// Reads the live results HTML table published by the author at joshuasnider.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://www.joshuasnider.com/update/ai/benchmark/blackjack/2025/09/15/Blackjack-Bench/';

const UNDATED_GEMINI_25 = /^gemini\s+2\.5\s+(?:pro|flash(?:\s+lite)?)$/i;

function parseModelAndSetting(raw: string): { model: string; setting?: string } {
  // Strip footnote markers (e.g. trailing superscript digits like "1") and normalize non-breaking hyphens.
  const cleaned = raw.replace(/\u2011/g, '-').replace(/\s*\d+$/, '').trim();
  const paren = cleaned.match(/^(.+?)\s*\(([^)]+)\)$/);
  let model = paren ? paren[1].trim() : cleaned;
  const setting = paren ? paren[2].trim() : undefined;
  if (UNDATED_GEMINI_25.test(model)) model = `${model} (snapshot unspecified)`;
  return { model, ...(setting ? { setting } : {}) };
}

const breakdownNames: Record<string, string> = {
  'gemma3-12bit-qat-complete-breakdown': 'Gemma3 12B-IT QAT',
  'gemini-25-flash-nonthinking-chaotic-errors': 'Gemini 2.5 Flash (no thinking)',
  'gemini-25-flash-thinking-detailed-breakdown': 'Gemini 2.5 Flash (thinking)',
  'claude-sonnet-4-thinking-detailed-breakdown': 'Claude Sonnet 4 (thinking)',
  'claude-sonnet-4-no-thinking-detailed-breakdown': 'Claude Sonnet 4 (no thinking)',
  'claude-opus-41-no-thinking-detailed-breakdown': 'Claude Opus 4.1 (no thinking)',
  'gpt5-medium-thinking-detailed-breakdown': 'GPT-5 (thinking, medium)',
  'gpt5-no-thinking-detailed-breakdown': 'GPT-5 (no thinking)',
  'gpt5-nano-medium-thinking-detailed-breakdown': 'GPT-5 Nano (thinking, medium)',
  'gpt5-nano-no-thinking-detailed-breakdown': 'GPT-5 Nano (no thinking)',
  'gemini-25-pro-detailed-breakdown': 'Gemini 2.5 Pro (thinking)',
  'gemini-25-flash-lite-detailed-breakdown': 'Gemini 2.5 Flash Lite',
  'sonoma-sky-alpha-detailed-breakdown': 'Sonoma Sky Alpha (thinking)',
  'sonoma-dusk-alpha-detailed-breakdown': 'Sonoma Dusk Alpha',
};

function breakdowns(html: string, stats: NonNullable<Leaderboard['stats']>) {
  const out = new Map<string, { total: number; values: Record<string, number> }>();
  const actions = ['HIT', 'STAND', 'DOUBLE', 'SPLIT'];
  for (const section of html.split(/<h3\b/i).slice(1)) {
    const id = section.match(/^\s+id="([^"]+)"/)?.[1];
    const label = id && breakdownNames[id];
    if (!label) continue;
    if (out.has(label)) throw new Error('Duplicate BlackjackBench detail for ' + label);
    const [grid, mistakes] = tables(section).map((t) => t.map((r) => r.map((c) => c.text.trim())));
    if (grid?.[0]?.join('|') !== ['baseline\\agent', ...actions, 'row_total', 'row_mistake_rate'].join('|') ||
        grid.length !== 6 || grid[5][0] !== 'total' || mistakes?.[0]?.slice(0, 4).join('|') !== 'Category|Dealer|Baseline|Agent')
      throw new Error('BlackjackBench detail columns changed for ' + label);
    const values: Record<string, number> = {};
    const add = (key: string, name: string, text: string, unit: string, note: string, multiplier = 1) => {
      const m = text.match(/^(\d+(?:\.\d+)?)%?$/);
      if (!m || key in values) throw new Error('Bad BlackjackBench detail for ' + label + ' / ' + key);
      if (multiplier === 100 && !/^[01]\.\d{3}$/.test(m[1])) throw new Error('Unexpected matrix rate for ' + label);
      values[key] = multiplier === 100 ? Number(m[1].replace('.', '')) / 10 : Number(m[1]);
      stats[key] = { name, unit, note };
    };
    for (const [i, row] of grid.slice(1).entries()) {
      const base = i === 4 ? 'total' : actions[i];
      if (row[0] !== base || row.length !== 7) throw new Error('Unexpected BlackjackBench matrix row');
      const prefix = 'grid_' + base.toLowerCase();
      const title = i === 4 ? 'All baseline actions' : 'Baseline ' + base;
      const note = 'Published policy-grid confusion matrix. Counts include all decisions.';
      actions.forEach((action, k) => {
        add(prefix + '_' + action.toLowerCase(), title + ', agent ' + action, row[k + 1], 'count', note);
      });
      if (i < 4) add(prefix + '_count', title + ' decisions', row[5], 'count', note);
      // Table 1 rounds several mistake rates more coarsely than this matrix.
      add(prefix + '_rate', title + ' mistake rate', row[6], '%', note, 100);
    }
    const withLoss = mistakes[0].length === 7;
    if (mistakes[0].slice(4).join('|') !== (withLoss ? 'Count|Weighted EV Loss|Share' : 'Mistakes|Weighted Share'))
      throw new Error('BlackjackBench mistake table changed');
    for (const row of mistakes.slice(1)) {
      const [category, dealer, baseline, agent] = row;
      if (row.length !== mistakes[0].length || !actions.includes(baseline) || !actions.includes(agent) || !row.at(-1)?.endsWith('%'))
        throw new Error('Unexpected BlackjackBench action pair');
      const key = 'first_' + row.slice(0, 4).join('_').toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const name = category + ', dealer ' + dealer + ', baseline ' + baseline + ', agent ' + agent;
      const note = 'The report lists selected first-decision mistakes. Unlisted combinations have no reported value.';
      add(key + '_count', name + ' count', row[4], 'count', note);
      if (withLoss) add(key + '_loss', name + ' weighted EV loss', row[5], 'score', note);
      add(key + '_share', name + ' weighted share', row.at(-1)!, '%', note);
    }
    out.set(label, { total: Number(grid[5][5]), values });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'blackjackbench',
  url: URL,
  feed: URL,
  headline: 'Expected value delta versus optimal six-deck H17 basic strategy in percentage points (higher is better, 0.0 matches basic strategy).',
  terms: 'Public benchmark results table published by Joshua Snider at joshuasnider.com.',
  stats: {
    mistakeRate: { name: 'Mistake rate', unit: '%', better: 'lower' },
    decisions: { name: 'Decisions evaluated', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    // Strip superscript footnote anchors before parsing cell text so model names do not pick up footnote digits.
    const cleanHtml = html.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '');
    const t = tables(cleanHtml)[0];
    if (!t || t.length < 5) throw new Error('BlackjackBench leaderboard table not found');
    const stats = { ...board.stats };
    const details = breakdowns(cleanHtml, stats);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 4) continue;
      const rawModel = r[0].text.trim();
      const evDelta = num(r[1].text);
      if (!rawModel || evDelta === undefined) continue;
      if (/^basic strategy$/i.test(rawModel)) continue;
      const { model, setting } = parseModelAndSetting(rawModel);
      const metrics: Record<string, number> = {};
      const mistake = num(r[2].text);
      const decisions = num(r[3].text);
      if (mistake !== undefined) metrics.mistakeRate = mistake;
      if (decisions !== undefined) metrics.decisions = decisions;
      const label = rawModel.replace(/\u2011/g, '-');
      const detail = details.get(label);
      if (!detail || detail.total !== decisions) throw new Error('BlackjackBench mismatched decision total for ' + label);
      Object.assign(metrics, detail.values);
      details.delete(label);
      rows.push({
        model,
        score: evDelta,
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (details.size) throw new Error('Unmatched BlackjackBench detail section');
    board.stats = stats;
    if (rows.length < 8) throw new Error(`BlackjackBench returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
