import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const base = 'https://raw.githubusercontent.com/zjukg/EvolvingResearch/main/';
const feed = base + 'README.md';
const guide = base + 'docs/EVALUATION_DETAILS.md';
const roster = new Map<string, string>([
  ['Ling-3.3-flash', 'ling-3-3-flash'],
  ['Kimi K3.1 Pro', 'kimi-k3-1-pro'],
  ['DeepSeek-V4.1-Flash-1214', 'deepseek-v4-1-flash-1214'],
  ['MiniMax M4', 'minimax-m4'],
  ['Qwen4-Max', 'qwen4-max'],
  ['Kimi K3', 'kimi-k3'],
  ['GLM-5.3', 'glm-5-3'],
  ['DeepSeek-V4-Flash-0731', 'deepseek-v4-flash-0731'],
  ['GLM-5.4', 'glm-5-4'],
  ['DeepSeek-V4-Pro-0813', 'deepseek-v4-pro-0813'],
  ['Claude Sonnet 5', 'claude-sonnet-5'],
]);

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('EvolvingResearch: ' + why);
}

function visible(markdown: string): string {
  return markdown.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/^ {0,3}(```|~~~)[^\n]*\n[\s\S]*?^ {0,3}\1 *$/gm, '');
}

function section(page: string, heading: string): string {
  const chunks = page.split(/^## /m).slice(1).filter(part => part.startsWith(heading + '\n'));
  check(chunks.length === 1, 'missing or duplicate ' + heading);
  return chunks[0].slice(heading.length).trim();
}

function cells(line: string, n: number): string[] {
  const row = line.split('|').map(c => c.trim());
  check(row.length === n + 2 && !row[0] && !row[n + 1], 'table width or boundary');
  return row.slice(1, -1);
}

function scores(table: string, ranked: boolean): Map<string, number[]> {
  const columns = ranked ? 'Rank|Model|Overall ↑|Q ↑|U ↑|P ↑' : 'Model|Deepening|Withdrawal|Switching|Mixed';
  const n = ranked ? 6 : 5;
  const [header, rule, ...lines] = table.split('\n');
  check(lines.length >= roster.size, 'incomplete roster');
  check(cells(header, n).join('|') === columns && cells(rule, n).every(c => /^:?-{3,}:?$/.test(c)), 'columns');
  const data = new Map<string, number[]>();
  let previous = 100;
  for (const [i, line] of lines.entries()) {
    const row = cells(line, n);
    if (ranked) check(row.shift() === (['🥇', '🥈', '🥉'][i] ?? String(i + 1)), 'rank');
    const [model, ...raw] = row;
    // New names remain unlisted until their exact checkpoints are reviewed.
    check(/^[\p{L}\p{N}][\p{L}\p{N} .,+_():\/-]{0,119}$/u.test(model) && !/\s{2}/.test(model) &&
      !/^(?:average|mean|median|total|human|baseline|random)\b/i.test(model) &&
      !data.has(model), 'invalid or duplicate model');
    const values = raw.map(s => {
      const value = s.replace(/^\*\*([^*]+)\*\*$/, '$1');
      check(/^(?:0|[1-9]\d{0,2})(?:\.\d+)?$/.test(value) && Number(value) <= 100, 'invalid score');
      return Number(value);
    });
    if (ranked) {
      check(values[0] <= previous, 'overall order');
      previous = values[0];
    }
    data.set(model, values);
  }
  check([...roster.keys()].every(model => data.has(model)), 'missing reviewed model');
  return data;
}

function protocol(details: string): void {
  const page = visible(details);
  const scoring = section(page, 'Judging and scoring');
  check(scoring.includes('A scenario score is the equally weighted mean of its episode scores.') &&
    scoring.includes('Overall is the equally weighted mean of the four scenario scores') &&
    scoring.includes(String.raw`\mathrm{Overall}=\frac{10Q+7U+7P}{24}.`), 'aggregation');
  const lines = section(page, 'Leaderboard Evaluation Settings').split('\n');
  const settings = [
    /^Setting\|Configuration$/,
    /^---\|---$/,
    /^Evaluation scope\|All 150 research tasks across four scenarios \(543 turns\)$/,
    /^Agent framework\|A shared ReAct harness with identical system prompts and execution limits$/,
    /^Tools\|Web search \(Serper\), web fetching \(Jina Reader\), and Python execution\./,
    /^\*\*Multi-turn interaction\*\*\|Each subsequent user query is appended to the agent’s complete execution history,/,
    /^Model configuration\|Each model’s highest supported reasoning setting and a context limit of 1M tokens$/,
    /^Judge\|DeepSeek-V4-Pro-0813 with temperature set to 0 and thinking disabled$/,
    /^Judgment aggregation\|Five independent judgments per content or scope evaluation, with item-level majority voting before scoring$/,
  ];
  check(lines.length === settings.length && lines.every((line, i) => settings[i].test(cells(line, 2).join('|'))),
    'evaluation settings');
}

export function evolvingResearchRows(readme: string, details: string): LeaderboardRow[] {
  protocol(details);
  const page = visible(readme);
  check(section(page, 'Dataset').includes('150 multi-turn research tasks spanning 543 turns'), 'dataset');
  const evaluation = section(page, 'Evaluation');
  check(evaluation.includes('Overall is the equally weighted average of the four scenario scores') &&
    page.includes('We used **DeepSeek-V4-Pro-0813** as the judge for all results reported on the leaderboard'), 'evaluation');
  const blocks = section(page, 'Leaderboard').split(/\n(?:[ \t]*\n)+/);
  const [main, legend, summary, scenarios, end] = blocks;
  check(blocks.length === 5 && summary === '<details open>\n<summary>Scores by scenario</summary>' &&
    end === '</details>', 'scenario section');
  check(legend.startsWith('**Q** — Continuing requirement satisfaction · **U** — Newly applicable requirement satisfaction · **P** — Scope compliance<br>\n' +
    '*0–100 scale · Shared ReAct harness · DeepSeek-V4-Pro-0813 as judge · '), 'definitions, scale or judge');
  const overall = scores(main, true);
  const parts = scores(scenarios, false);
  check(parts.size === overall.size && [...overall.keys()].every(name => parts.has(name)), 'different model lists');
  // The two tables can sort independently. The board supplies Overall. The five votes are per check.
  return [...overall].map(([model, [score, q, u, p]]) => {
    const [deepening, withdrawal, switching, mixed] = parts.get(model)!;
    // Check the two published identities with up to 0.005 rounding on each side.
    // Retain the printed Overall, even when recomputing it would change the last digit.
    check(Math.abs((deepening + withdrawal + switching + mixed) / 4 - score) <= 0.0100001 &&
      Math.abs((10 * q + 7 * u + 7 * p) / 24 - score) <= 0.0100001, 'inconsistent overall score');
    return {
      model, score, harness: 'ReAct', setting: 'Highest supported reasoning, 1M context',
      metrics: { q, u, p, deepening, withdrawal, switching, mixed }, preserveSourceNumbers: true,
    };
  });
}

export default {
  benchmark: 'evolvingresearch', url: 'https://github.com/zjukg/EvolvingResearch#leaderboard', feed,
  terms: 'The authors publish the leaderboard and evaluation guide in their public MIT-licensed repository.',
  headline: 'The authors weight the four scenarios equally. All systems use the same ReAct harness. Higher scores are better on the 0–100 scale.',
  retainParticipants: true, aliasesOnly: true, aliases: Object.fromEntries(roster),
  reference: ['ReAct'],
  parts: {
    deepening: { name: 'Deepening', group: 'Scenario' },
    withdrawal: { name: 'Withdrawal', group: 'Scenario' },
    switching: { name: 'Switching', group: 'Scenario' },
    mixed: { name: 'Mixed', group: 'Scenario' },
  },
  stats: {
    q: { name: 'Q · Continuing requirement satisfaction', unit: 'score', better: 'higher', note: 'The first turn includes all initial requirements.' },
    u: { name: 'U · Newly applicable requirement satisfaction', unit: 'score', better: 'higher', note: 'This includes restored requirements after the first turn.' },
    p: { name: 'P · Scope compliance', unit: 'score', better: 'higher', note: 'The judge checks whether reports respect changes that remove work from scope.' },
  },
  async fetch() { return evolvingResearchRows(await fetchText(feed), await fetchText(guide)); },
} satisfies Leaderboard;
