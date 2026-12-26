// SII paper, Appendix A.1–A.2. The site names models, but only the paper
// identifies the harness and the Claude fallbacks. Review new entrants first.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { bodyHooks } from '../lib/util.ts';
import { aggregates, terms } from '../lib/boards/sii.ts';

const url = 'https://scienceintelligence.org/sciopt';
const agents: Record<string, [string, string, string, string?, string[]?]> = {
  'GPT 6.3 Astra': ['gpt-6-3-astra', 'OpenAI', 'Codex'],
  'Claude Opus 5.6': ['claude-opus-5-6', 'Anthropic', 'Claude Code', 'four fallback runs', ['Claude Opus 5.5', 'Claude Opus 5']],
  'GPT 6.2 Astra': ['gpt-6-2-astra', 'OpenAI', 'Codex'],
  'Gemini 4 Neon': ['gemini-4-neon', 'Google', 'Antigravity CLI'],
  'Claude Fable 5.2': ['claude-fable-5-2', 'Anthropic', 'Claude Code'],
  'GPT 6.2 Sol': ['gpt-6-2-sol', 'OpenAI', 'Codex'],
  'Claude Opus 5.5': ['claude-opus-5-5', 'Anthropic', 'Claude Code', 'fallback steps on eight runs', ['Claude Opus 5']],
  'Claude Sonnet 5.5': ['claude-sonnet-5-5', 'Anthropic', 'Claude Code'],
  'DeepSeek v4.1 Flash 1214': ['deepseek-v4-1-flash-1214', 'DeepSeek', 'Claude Code'],
  'DeepSeek v4.1 Flash 1017': ['deepseek-v4-1-flash-1017', 'DeepSeek', 'Claude Code', 'publisher assigns 1017, possible build transition'],
};
const aliases = { ...Object.fromEntries(Object.entries(agents).map(([name, [id]]) => [name, id])), 'Claude Opus 5': 'claude-opus-5' };
// Each group has its own fit. The ratings are not components of a weighted score.
const fields = [
  ['math', 'Math. and computing', 24],
  ['physical', 'Physical', 21],
  ['chemistry', 'Chemistry and materials', 9],
  ['earth', 'Earth and environment', 16],
  ['biological', 'Biological', 12],
  ['engineering', 'Engineering', 24],
  ['medical', 'Medical', 12],
  ['social', 'Social and humanities', 6],
] as const;
const headers = [
  ['#', 'Agent', 'SII anchor = 1000', '95% interval', 'Mean score'],
  ['#', 'Agent', 'Cost of a run US$, list price; cheapest first', 'SII'],
  ['#', 'Agent', 'Minutes used of 240 median run; fastest first', 'SII'],
];
function ensure(valid: unknown, reason: string): asserts valid {
  if (!valid) throw new Error('SciOpt: ' + reason);
}

export function parseSciOpt(html: string): LeaderboardRow[] {
  const fragment = html.match(/<section\b[^>]*\bid="leaderboard"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
  ensure(fragment, 'missing leaderboard');
  const scope = text(html.match(/<dl class="kpis">([\s\S]*?)<\/dl>/)?.[1] ?? '');
  ensure(scope.startsWith('Tasks 124 Fields 39 Agents 10 Programs graded '), 'scope or roster changed');
  ensure(text(fragment).includes('One four-hour run per task, every model at reasoning effort xhigh, no web access.'), 'protocol changed');
  ensure(text(fragment).includes('95% interval over tasks'), 'uncertainty changed');
  const panels = tables(fragment);
  ensure(panels.length === 4, 'unexpected panels');
  const parsed = headers.map((header, index) => {
    const [head, ...body] = panels[index];
    ensure(head?.map(c => c.text).join('|') === header.join('|'), 'columns changed');
    ensure(body.length === Object.keys(agents).length, 'agent count changed');
    const values = new Map<string, string[]>();
    for (const [i, row] of body.entries()) {
      ensure(row.length === header.length && row[0].text === String(i + 1), 'unexpected row width or rank');
      const m = row[1].html.match(/<span class="model">([^<]+)<\/span>/)?.[1];
      ensure(m && Object.hasOwn(agents, m) && !values.has(m), 'unknown or duplicate agent');
      ensure(row[1].text === m + ' ' + agents[m][1], 'agent attribution changed');
      values.set(m, row.slice(2).map(c => c.text));
    }
    return values;
  });
  const [fieldHead, ...fieldRows] = panels[3];
  const names = ['#', 'Agent', 'SII', ...fields.map(([, name, count]) => name + ' ' + count + ' tasks')];
  ensure(fieldHead?.map(c => c.text).join('|') === names.join('|') && fieldRows.length === parsed[0].size, 'field panel changed');
  const ratings = new Map<string, Record<string, number>>();
  for (const [index, [agent, [score]]] of [...parsed[0]].entries()) {
    const row = fieldRows[index];
    ensure(row.length === names.length && row[0].text === String(index + 1) &&
      row[1].text === agent + ' ' + agents[agent][1] && row[2].text === score, 'field panel mismatch');
    ratings.set(agent, Object.fromEntries(fields.map(([id], j) => {
      const v = row[3 + j].text;
      ensure(/^-?\d+$/.test(v) && Number.isSafeInteger(Number(v)), 'missing or invalid field rating');
      return [id, Number(v)];
    })));
  }
  let previous = Infinity;
  return [...parsed[0]].map(([model, [elo, interval, mean]]) => {
    const [dollars, costElo] = parsed[1].get(model)!;
    const [time, timeElo] = parsed[2].get(model)!;
    const bounds = interval.match(/^(\d+)–(\d+)$/);
    ensure(/^\d+$/.test(elo) && elo === costElo && elo === timeElo && bounds, 'inconsistent Elo or interval');
    const low = Number(bounds[1]), high = Number(bounds[2]), score = Number(elo);
    ensure(Number.isSafeInteger(high) && low <= score && score <= high && high > low && score <= previous, 'invalid ranking or bounds');
    previous = score;
    ensure(/^\$\d+\.\d\d$/.test(dollars) && /^\d+ min$/.test(time) && /^-?\d+\.\d+$/.test(mean), 'invalid cost, time or mean');
    const cost = Number(dollars.slice(1)), minutes = Number(time.split(' ')[0]);
    ensure(cost > 0 && Number.isFinite(cost) && Number.isFinite(Number(mean)) && minutes <= 240, 'invalid metrics');
    const [, , harness, note, fallback] = agents[model];
    const setting = ['xhigh effort', '4 h', note].filter(Boolean).join(' · ');
    return { model, score, low, high, trials: 1, harness, setting, cost, metrics: { mean: Number(mean), minutes, ...ratings.get(model) },
      ...(fallback ? { models: [model, ...fallback] } : {}) };
  });
}

const board: Leaderboard = {
  benchmark: 'sciopt', url, feed: url,
  terms, retainParticipants: true,
  headline: 'One four-hour run per agent on each of 124 tasks. The authors fit the Bradley–Terry rating with the anchor fixed at 1000.',
  aliases, aliasesOnly: true, harnesses: 'system', costPer: 'run',
  parts: Object.fromEntries(fields.map(([id, name, n]) => [id, {
    name: name + ' (' + n + ' tasks)', group: 'Field', unit: 'elo', better: 'higher',
    note: 'The authors fit a separate rating for this group with the anchor at 1000.',
  }])),
  stats: {
    mean: { name: 'Published mean score', unit: 'score', better: 'higher' },
    minutes: { name: 'Median minutes used', unit: 'minutes' },
  },
  async fetch() {
    const report = await aggregates(url, 'sciopt');
    const rows = parseSciOpt(report);
    for (const hook of bodyHooks) hook(url, report);
    return rows;
  },
};
export default board;
