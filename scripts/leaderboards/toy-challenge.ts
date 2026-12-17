import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/bijiaxihh/Toy-Challenge/main/README.md';
const levels = ['Perception', 'Control', 'Exploration', 'Induction'];
const sizes = [26, 27, 27, 27];
// The six multi-effort models each have three rows. Review new labels before assigning model credit.
const expected = new Map<string, string[]>([
  ...['GPT-6.2 Astra', 'GPT-6.2 Sol', 'Fable 5.2', 'GPT-6 Astra', 'GPT-6.1 Sol', 'Opus 5.5']
    .map((model): [string, string[]] => [model, ['Low', 'Medium', 'High']]),
  ['Qwen4-Max', ['Default']], ['Kimi K3.1 Pro', ['High']], ['HY4', ['High']], ['DeepSeek V4.1', ['High']],
]);

function cells(line: string) {
  if (!/^\|.*\|$/.test(line)) throw new Error('Malformed Toy Challenge row');
  return line.slice(1, -1).split('|').map(cell => cell.trim().replace(/^\*\*([^*]+)\*\*$/, '$1'));
}

// A displayed percentage must be possible for three binary trials on each task.
// This check never replaces a source score with an average of rounded level scores.
function successes(value: string, size: number): number {
  if (!/^(?:[0-9]|[1-9][0-9]|100)\.[0-9]$/.test(value)) throw new Error('Invalid Toy Challenge percentage');
  const count = Math.round(Number(value) * (size * 3) / 100);
  if (count > size * 3 || (count * 100 / (size * 3)).toFixed(1) !== value) {
    throw new Error('Impossible Toy Challenge success count');
  }
  return count;
}

export function toyChallengeRows(markdown: string): LeaderboardRow[] {
  const lines = markdown.split(/\r?\n/).map(s => s.trim());
  const start = lines.indexOf('## Main Results');
  const end = lines.indexOf('## Benchmark Overview');
  if (start < 0 || end <= start || lines.lastIndexOf('## Main Results') !== start ||
      lines.lastIndexOf('## Benchmark Overview') !== end) throw new Error('Check Toy Challenge sections');
  const section = lines.slice(start + 1, end);
  const descriptions = section.filter(s => s.startsWith('We evaluate '));
  if (descriptions.length !== 1) throw new Error('Check Toy Challenge protocol count');
  const protocol = descriptions[0].replaceAll('**', '');
  const scope = protocol.match(/^We evaluate (\d+) frontier models across (\d+) reasoning configurations on all 107 tasks\. /);
  if (!scope || !protocol.includes('Each configuration runs three independent repeats per task under a shared 40-round budget and a 64K-token per-round output ceiling.') ||
      !protocol.includes('Scores report avg@3 (%) (averaged across 3 repeats per task, then equally across all 107 tasks)') ||
      !protocol.includes('Tokens / Step reports median output tokens per interaction round.')) {
    throw new Error('Check Toy Challenge protocol');
  }
  const boundary = lines.indexOf('### Pure-Visual Interaction Protocol');
  if (boundary <= end || lines.lastIndexOf('### Pure-Visual Interaction Protocol') !== boundary) {
    throw new Error('Check Toy Challenge overview');
  }
  const overview = lines.slice(end + 1, boundary);
  const levelRows = overview.filter(l => /^\| Information (Use|Acquisition) \|/.test(l)).map(cells);
  if (!overview.includes('| **Total** | **All Four Levels** | Shared **40-round** interaction budget per trial | **107** |') ||
      levelRows.length !== 4 || levels.some((name, i) =>
    levelRows[i].length !== 4 || levelRows[i][0] !== (i < 2 ? 'Information Use' : 'Information Acquisition') ||
    levelRows[i][1] !== 'L' + (i + 1) + ' · ' + name || levelRows[i][3] !== String(sizes[i]))) {
    throw new Error('Check Toy Challenge levels');
  }

  const table = section.filter(line => line.includes('|')).map(cells);
  if (table[0]?.join('|') !== 'Model|Effort|Overall|L1|L2|L3|L4|Tokens / Step' ||
      table[1]?.length !== 8 || table[1].some(s => !/^:?-{3,}:?$/.test(s)) || table.length !== Number(scope[2]) + 2) {
    throw new Error('Check Toy Challenge header or row count');
  }
  const seen = new Set<string>();
  const models = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const row of table.slice(2)) {
    const [model, setting, score, a, b, c, d, tokens] = row;
    const key = JSON.stringify([model, setting]);
    if (row.length !== 8 || !expected.get(model)?.includes(setting) || seen.has(key) ||
        !/^(?:[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d{3,})$/.test(tokens)) {
      throw new Error('Check Toy Challenge model, effort or tokens');
    }
    seen.add(key);
    models.add(model);
    const medianTokensPerStep = Number(tokens.replaceAll(',', ''));
    const total = [a, b, c, d].reduce((n, s, i) => n + successes(s, sizes[i]), 0);
    if (medianTokensPerStep > 65536 || successes(score, 107) !== total) throw new Error('Check Toy Challenge totals');
    rows.push({
      model, setting, score: Number(score), trials: 3,
      metrics: { l1: Number(a), l2: Number(b), l3: Number(c), l4: Number(d), medianTokensPerStep },
    });
  }
  if (models.size !== Number(scope[1]) || rows.length !== [...expected.values()].reduce((n, tiers) => n + tiers.length, 0)) throw new Error('Incomplete Toy Challenge cohort');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'toy-challenge', feed, url: 'https://github.com/bijiaxihh/Toy-Challenge#main-results',
  terms: 'The authors publish aggregate results in their public GitHub README. The reader uses the Main Results table and checks the task counts.',
  headline: 'The authors average three attempts per task and give all 107 tasks equal weight. Each attempt allows 40 rounds.',
  parts: Object.fromEntries(levels.map((name, i) => ['l' + (i + 1), {
    name: 'L' + (i + 1) + ' · ' + name, group: i < 2 ? 'Information use' : 'Information acquisition',
    note: sizes[i] + ' tasks.', unit: '%', better: 'higher' as const,
  }])),
  // The built-in tokens column means average output per task. This statistic is a median per round.
  stats: {
    medianTokensPerStep: { name: 'Median output tokens per step', unit: 'tokens', note: 'The authors count tokens per interaction round.' },
  },
  aliases: { 'Fable 5.2': 'claude-fable-5-2', 'Opus 5.5': 'claude-opus-5-5', HY4: 'tencent-hy4' },
  fetch: async () => toyChallengeRows(await fetchText(feed)),
};
export default board;
