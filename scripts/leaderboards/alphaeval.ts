// AlphaEval's 94-task release. The previous site reader omitted the value
// bounds and the repeated-run estimates from Tables 3 and 4.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2604.12162v1';
const link = 'https://arxiv.org/html/2604.12162#S5.T3';
const domains = [
  ['hr', 'Human Resources', 'Human resources'],
  ['fni', 'Finance & Investment', 'Finance and investment'],
  ['poo', 'Procurement & Operations', 'Procurement and operations'],
  ['swe', 'Software Engineering', 'Software engineering'],
  ['hls', 'Healthcare & Life Sciences', 'Healthcare and life sciences'],
  ['tr', 'Technology Research', 'Technology research'],
] as const;
const stats: Record<string, BoardStat> = {};
for (const bound of ['Low', 'High']) {
  stats['replacementValue' + bound] = {
    name: 'Human work value, ' + (bound === 'Low' ? 'lower' : 'upper') + ' estimate (USD thousands)',
    unit: 'thousands', note: 'The paper estimates the value of human work in thousands of US dollars.',
  };
}
const note = 'The paper reports three runs with Claude Code and Claude Opus 4.6.';
for (const [key, , label] of domains) {
  for (const [suffix, what] of [
    ['Std', 'standard deviation'], ['CiLow', '95% interval lower bound'], ['CiHigh', '95% interval upper bound'],
  ]) stats[key + suffix] = { name: label + ' ' + what, unit: '%', note };
}
stats.overallStd = { name: 'Overall standard deviation', unit: '%', note };

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('AlphaEval paper configuration or results changed');
}

export function alphaEvalRows(html: string): LeaderboardRow[] {
  function table(id: string, caption: string, digest: string) {
    const pieces = html.split('id="' + id + '"');
    check(pieces.length === 2);
    const body = pieces[1].split('</figure>')[0];
    const captions = [...body.matchAll(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/g)];
    check(captions.length === 1 && text(captions[0][1]).includes(caption));
    const found = tables(body);
    check(found.length === 1);
    return reviewedTable([grid(found[0])], digest);
  }
  const scores = table('S5.T3', 'Average scores (0–100) on AlphaEval across six O*NET domains.', '1f480b94e4c43181ca45');
  const repeated = table('S5.T4', 'Repeated evaluation results for Claude Code + Opus 4.6 (3 runs).', '962ea04bd86a62ddd807');
  check(scores.length === 16 && scores[1].slice(2, 8).join() === '(11),(22),(23),(11),(16),(11)' &&
    repeated.length === 8 && repeated[7][0] === 'Overall');
  return scores.slice(2).map(cells => {
    const [agent, name] = cells;
    const score = numberIn(cells[8]);
    const metrics: Record<string, number> = {};
    for (const [i, [key]] of domains.entries()) metrics[key] = numberIn(cells[i + 2]);
    const bounds = /^(\d+)–(\d+)$/.exec(cells[9]);
    check(bounds);
    metrics.replacementValueLow = numberIn(bounds[1]);
    metrics.replacementValueHigh = numberIn(bounds[2]);
    // The paper's product table identifies both Codex versions as the CLI.
    const row: LeaderboardRow = {
      model: name === 'Gemini 3 Pro' ? name + ' [snapshot unspecified]' : name,
      harness: agent === 'Codex' ? 'Codex CLI' : agent, setting: 'Average of 94 tasks', score, metrics, link,
    };
    if (agent === 'Claude Code' && name === 'Claude Opus 4.6') {
      for (const [i, [, mean, std, interval]] of repeated.slice(1).entries()) {
        const ci = /^\[([\d.]+), ([\d.]+)\]$/.exec(interval);
        check(ci);
        const low = numberIn(ci[1]), high = numberIn(ci[2]);
        check(low <= numberIn(mean) && numberIn(mean) <= high);
        if (i === domains.length) {
          check(numberIn(mean) === score);
          metrics.overallStd = numberIn(std);
          row.low = low;
          row.high = high;
          row.trials = 3;
        } else {
          const key = domains[i][0];
          check(numberIn(mean) === metrics[key]);
          metrics[key + 'Std'] = numberIn(std);
          metrics[key + 'CiLow'] = low;
          metrics[key + 'CiHigh'] = high;
        }
      }
    }
    return row;
  }).sort((a, b) => b.score - a.score);
}

export default {
  benchmark: 'alphaeval', harnesses: 'system', url: link, feed, static: 'paper', terms: PAPER_TERMS,
  parts: Object.fromEntries(domains.map(([key, name]) => [key, { name, group: 'Domain' }])),
  stats, preserveSpreadLabels: true,
  async fetch() { return alphaEvalRows(await paperHtml(feed)); },
} satisfies Leaderboard;
