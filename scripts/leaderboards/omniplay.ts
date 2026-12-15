// Only the two published overall rank fields give the order. The five games have incompatible units.
// The authors' raw tournament counts do not reproduce their printed rates. Retain the reported rates
// and omit those counts. Add the paper's Table 18 details only to the matching original measurements.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, key } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/fuqingbie/omni-game-benchmark/main/README.md';
const names = ['whispered', 'echoes', 'phantom', 'alchemist', 'blasting'];
const rawNames = [
  'whisperedEasySteps',
  'whisperedMediumSteps',
  'whisperedHardSteps',
  'echoesEasyRaw',
  'echoesMediumRaw',
  'echoesHardRaw',
  'alchemistDefaultRaw',
  'phantomEasyRaw',
  'phantomMediumRaw',
  'phantomHardRaw',
  'nonTournamentRank',
];
const supplement = new Map<
  string,
  { model: string; provider: string; published: number[]; details: Record<string, number> }
>([
  [
    'Gemini 2.5 Pro',
    {
      model: 'Gemini 2.5 Pro (OmniPlay, unspecified version)',
      provider: 'Google',
      published: [
        97.5, 223.4, 83.2, 28.4, 36.11, 7.6, 10.2, 36.2, 4.7, 4.0, 7.8, 43.15, 83.51, 78.81, 91.62, 1.0, 0.48, 6.8,
      ],
      details: {
        whisperedEasyNps: 98.2,
        whisperedEasyNpsSd: 4.2,
        whisperedEasyNpsSe: 0.6,
        whisperedMediumNps: 99.2,
        whisperedMediumNpsSd: 3.5,
        whisperedMediumNpsSe: 0.5,
        whisperedHardNps: 95.2,
        whisperedHardNpsSd: 8.5,
        whisperedHardNpsSe: 1.2,
        echoesEasyNps: 114.1,
        echoesEasyNpsSd: 12.0,
        echoesEasyNpsSe: 1.7,
        echoesMediumNps: 157.0,
        echoesMediumNpsSd: 18.4,
        echoesMediumNpsSe: 2.6,
        echoesHardNps: 399.2,
        echoesHardNpsSd: 25.5,
        echoesHardNpsSe: 3.6,
        alchemistDefaultNps: 28.4,
        alchemistDefaultNpsSd: 33.2,
        alchemistDefaultNpsSe: 4.7,
        phantomEasyNps: 88.6,
        phantomEasyNpsSd: 19.8,
        phantomEasyNpsSe: 2.8,
        phantomMediumNps: 73.6,
        phantomMediumNpsSd: 26.9,
        phantomMediumNpsSe: 3.8,
        phantomHardNps: 87.5,
        phantomHardNpsSd: 24.7,
        phantomHardNpsSe: 3.5,
      },
    },
  ],
  [
    'Gemini 2.5 Flash',
    {
      model: 'Gemini 2.5 Flash (OmniPlay, unspecified version)',
      provider: 'Google',
      published: [
        95.5, 23.7, 49.1, 10.5, 28.95, 16.1, 23.2, 37.15, 0.0, 0.0, 1.9, 32.05, 80.39, 31.2, 73.54, 2.7, 0.453,
        6.4,
      ],
      details: {
        whisperedEasyNps: 95.9,
        whisperedEasyNpsSd: 7.1,
        whisperedEasyNpsSe: 1.0,
        whisperedMediumNps: 95.7,
        whisperedMediumNpsSd: 8.5,
        whisperedMediumNpsSe: 1.2,
        whisperedHardNps: 95.0,
        whisperedHardNpsSd: 9.2,
        whisperedHardNpsSe: 1.3,
        echoesEasyNps: -7.7,
        echoesEasyNpsSd: 31.8,
        echoesEasyNpsSe: 4.5,
        echoesMediumNps: -2.5,
        echoesMediumNpsSd: 33.2,
        echoesMediumNpsSe: 4.7,
        echoesHardNps: 81.4,
        echoesHardNpsSd: 29.7,
        echoesHardNpsSe: 4.2,
        alchemistDefaultNps: 10.5,
        alchemistDefaultNpsSd: 38.9,
        alchemistDefaultNpsSe: 5.5,
        phantomEasyNps: 86.5,
        phantomEasyNpsSd: 22.6,
        phantomEasyNpsSe: 3.2,
        phantomMediumNps: 6.3,
        phantomMediumNpsSd: 36.8,
        phantomMediumNpsSe: 5.2,
        phantomHardNps: 54.5,
        phantomHardNpsSd: 33.2,
        phantomHardNpsSe: 4.7,
      },
    },
  ],
  [
    'Baichuan-Omni-1.5',
    {
      model: 'Baichuan-Omni-1.5',
      provider: 'Baichuan',
      published: [
        88.7, -2.3, -3.5, 10.2, 17.65, 23.1, 31.0, 84.7, 0.2, 0.1, 0.0, 31.82, 29.15, 11.5, 19.6, 3.3, 0.382, 5.4,
      ],
      details: {
        whisperedEasyNps: 88.0,
        whisperedEasyNpsSd: 14.1,
        whisperedEasyNpsSe: 2.0,
        whisperedMediumNps: 93.2,
        whisperedMediumNpsSd: 9.9,
        whisperedMediumNpsSe: 1.4,
        whisperedHardNps: 85.0,
        whisperedHardNpsSd: 16.3,
        whisperedHardNpsSe: 2.3,
        echoesEasyNps: -4.5,
        echoesEasyNpsSd: 37.5,
        echoesEasyNpsSe: 5.3,
        echoesMediumNps: 0.0,
        echoesMediumNpsSd: 40.3,
        echoesMediumNpsSe: 5.7,
        echoesHardNps: -2.5,
        echoesHardNpsSd: 37.5,
        echoesHardNpsSe: 5.3,
        alchemistDefaultNps: 10.2,
        alchemistDefaultNpsSd: 39.6,
        alchemistDefaultNpsSe: 5.6,
        phantomEasyNps: 16.5,
        phantomEasyNpsSd: 38.9,
        phantomEasyNpsSe: 5.5,
        phantomMediumNps: -35.4,
        phantomMediumNpsSd: 49.5,
        phantomMediumNpsSe: 7.0,
        phantomHardNps: 8.3,
        phantomHardNpsSd: 43.8,
        phantomHardNpsSe: 6.2,
      },
    },
  ],
  [
    'MiniCPM-o-2.6',
    {
      model: 'MiniCPM-o-2.6',
      provider: 'OpenBMB',
      published: [
        86.4, -1.3, -30.7, 7.7, 19.35, 27.0, 34.4, 99.5, 0.1, 0.1, 0.0, 30.29, 3.1, 11.6, 8.93, 4.2, 0.395, 5.6,
      ],
      details: {
        whisperedEasyNps: 86.8,
        whisperedEasyNpsSd: 15.6,
        whisperedEasyNpsSe: 2.2,
        whisperedMediumNps: 90.8,
        whisperedMediumNpsSd: 12.0,
        whisperedMediumNpsSe: 1.7,
        whisperedHardNps: 81.7,
        whisperedHardNpsSd: 18.4,
        whisperedHardNpsSe: 2.6,
        echoesEasyNps: -3.8,
        echoesEasyNpsSd: 38.2,
        echoesEasyNpsSe: 5.4,
        echoesMediumNps: 2.5,
        echoesMediumNpsSd: 43.1,
        echoesMediumNpsSe: 6.1,
        echoesHardNps: -2.5,
        echoesHardNpsSd: 38.9,
        echoesHardNpsSe: 5.5,
        alchemistDefaultNps: 7.7,
        alchemistDefaultNpsSd: 43.1,
        alchemistDefaultNpsSe: 6.1,
        phantomEasyNps: -28.4,
        phantomEasyNpsSd: 48.1,
        phantomEasyNpsSe: 6.8,
        phantomMediumNps: -42.2,
        phantomMediumNpsSd: 50.9,
        phantomMediumNpsSe: 7.2,
        phantomHardNps: -21.5,
        phantomHardNpsSd: 49.5,
        phantomHardNpsSe: 7.0,
      },
    },
  ],
  [
    'VITA-1.5',
    {
      model: 'VITA-1.5',
      provider: 'Open',
      published: [
        81.9, -3.6, -52.2, -8.9, 7.41, 36.1, 52.8, 94.8, 0.1, 0.0, 0.0, 20.01, 0.0, 0.0, 0.0, 5.1, 0.262, 3.7,
      ],
      details: {
        whisperedEasyNps: 78.6,
        whisperedEasyNpsSd: 17.7,
        whisperedEasyNpsSe: 2.5,
        whisperedMediumNps: 84.4,
        whisperedMediumNpsSd: 16.3,
        whisperedMediumNpsSe: 2.3,
        whisperedHardNps: 82.7,
        whisperedHardNpsSd: 19.1,
        whisperedHardNpsSe: 2.7,
        echoesEasyNps: -6.1,
        echoesEasyNpsSd: 41.0,
        echoesEasyNpsSe: 5.8,
        echoesMediumNps: -2.3,
        echoesMediumNpsSd: 44.5,
        echoesMediumNpsSe: 6.3,
        echoesHardNps: -2.5,
        echoesHardNpsSd: 41.7,
        echoesHardNpsSe: 5.9,
        alchemistDefaultNps: -8.9,
        alchemistDefaultNpsSd: 48.1,
        alchemistDefaultNpsSe: 6.8,
        phantomEasyNps: -38.1,
        phantomEasyNpsSd: 53.0,
        phantomEasyNpsSe: 7.5,
        phantomMediumNps: -69.3,
        phantomMediumNpsSd: 35.4,
        phantomMediumNpsSe: 5.0,
        phantomHardNps: -49.2,
        phantomHardNpsSd: 42.4,
        phantomHardNpsSe: 6.0,
      },
    },
  ],
  [
    'Qwen-2.5-Omni',
    {
      model: 'Qwen-2.5-Omni',
      provider: 'Alibaba',
      published: [
        73.6, -2.7, -7.8, 9.2, 11.76, 70.3, 64.2, 128.2, 0.1, 0.0, 0.0, 31.23, 5.13, 23.74, 23.34, 4.5, 0.323, 4.6,
      ],
      details: {
        whisperedEasyNps: 66.6,
        whisperedEasyNpsSd: 21.2,
        whisperedEasyNpsSe: 3.0,
        whisperedMediumNps: 78.6,
        whisperedMediumNpsSd: 19.8,
        whisperedMediumNpsSe: 2.8,
        whisperedHardNps: 75.6,
        whisperedHardNpsSd: 23.3,
        whisperedHardNpsSe: 3.3,
        echoesEasyNps: -3.8,
        echoesEasyNpsSd: 36.1,
        echoesEasyNpsSe: 5.1,
        echoesMediumNps: -2.5,
        echoesMediumNpsSd: 39.6,
        echoesMediumNpsSe: 5.6,
        echoesHardNps: -1.7,
        echoesHardNpsSd: 34.6,
        echoesHardNpsSe: 4.9,
        alchemistDefaultNps: 9.2,
        alchemistDefaultNpsSd: 41.0,
        alchemistDefaultNpsSe: 5.8,
        phantomEasyNps: -25.6,
        phantomEasyNpsSd: 45.2,
        phantomEasyNpsSe: 6.4,
        phantomMediumNps: -9.1,
        phantomMediumNpsSd: 43.1,
        phantomMediumNpsSe: 6.1,
        phantomHardNps: 11.2,
        phantomHardNpsSd: 41.0,
        phantomHardNpsSe: 5.8,
      },
    },
  ],
]);
function check(valid: unknown): asserts valid {
  if (!valid) throw Error('OmniPlay leaderboard changed. Review the linked tables and paper before syncing.');
}
function number(s: string, percent = false) {
  check((percent ? /^(?:0|[1-9]\d*)(?:\.\d+)?%$/ : /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/).test(s));
  const n = Number(percent ? s.slice(0, -1) : s);
  check(Number.isFinite(n) && (!percent || (n >= 0 && n <= 100)));
  return n;
}
function position(s: string) {
  const podium = ['🥇', '🥈', '🥉'];
  if (podium.includes(s)) return podium.indexOf(s) + 1;
  check(/^[1-9]\d*$/.test(s));
  return Number(s);
}
function ordinal(rank: number) {
  const digit = rank % 10;
  const suffix =
    rank % 100 >= 11 && rank % 100 <= 13
      ? 'th'
      : digit === 1
        ? 'st'
        : digit === 2
          ? 'nd'
          : digit === 3
            ? 'rd'
            : 'th';
  return (['', '🥇 ', '🥈 ', '🥉 '][rank] ?? '') + rank + suffix;
}
function section(lines: string[], title: string, header: string[]) {
  const index = lines.indexOf(title);
  check(index >= 0 && index === lines.lastIndexOf(title));
  const rows: string[][] = [];
  const text = lines.slice(index + 1);
  for (const line of text) {
    if (line.startsWith('#') || line === '</details>' || line === '---') break;
    if (!line.trim()) continue;
    if (!line.startsWith('|')) {
      check(!rows.length || line.startsWith('>'));
      continue;
    }
    check(line.endsWith('|'));
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((v) =>
        v
          .trim()
          .replace(/^\*\*([^*]+)\*\*$/, '$1')
          .replace(/^\*([^*]+)\*$/, '$1'),
      );
    check(cells.length === header.length);
    rows.push(cells);
  }
  check(rows.length > 2 && rows[0].join('|') === header.join('|') && rows[1].every((s) => /^:?-+:?$/.test(s)));
  return rows.slice(2);
}
function indexBy(rows: string[][], column: number) {
  const records = new Map(rows.map((r) => [r[column], r]));
  check(!records.has('') && records.size === rows.length);
  return records;
}
const board: Leaderboard = {
  benchmark: 'omniplay',
  url: 'https://github.com/fuqingbie/omni-game-benchmark#-overall-ranking',
  feed,
  terms: 'The OmniPlay authors publish the overall ranking and game results in their public repository.',
  headline:
    'The authors rank systems across five games. First place is best. Four games use performance scores relative to human experts. The fifth reports a tournament win rate.',
  parts: {
    whispered: {
      name: 'Whispered Pathfinding',
      unit: 'score',
      better: 'higher',
      note: 'The human expert reference scores 100. A negative score falls below the random reference.',
    },
    echoes: {
      name: 'Myriad Echoes',
      unit: 'score',
      better: 'higher',
      note: 'The human expert reference scores 100. A negative score falls below the random reference.',
    },
    phantom: {
      name: 'Phantom Soldiers',
      unit: 'score',
      better: 'higher',
      note: 'The human expert reference scores 100. A negative score falls below the random reference.',
    },
    alchemist: {
      name: 'The Alchemist’s Melody',
      unit: 'score',
      better: 'higher',
      note: 'The human expert reference scores 100. A negative score falls below the random reference.',
    },
    blasting: {
      name: 'Blasting Showdown',
      unit: '%',
      better: 'higher',
      note: 'The authors report this win rate. It differs from the ratio of their printed win and game counts.',
    },
  },
  stats: {
    whisperedEasySteps: { name: 'Whispered Pathfinding (Easy) · steps', unit: 'score', better: 'lower' },
    whisperedEasyNps: {
      name: 'Whispered Pathfinding (Easy) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    whisperedMediumSteps: { name: 'Whispered Pathfinding (Medium) · steps', unit: 'score', better: 'lower' },
    whisperedMediumNps: {
      name: 'Whispered Pathfinding (Medium) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    whisperedHardSteps: { name: 'Whispered Pathfinding (Hard) · steps', unit: 'score', better: 'lower' },
    whisperedHardNps: {
      name: 'Whispered Pathfinding (Hard) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    echoesEasyRaw: { name: 'Myriad Echoes (Easy) · raw score', unit: 'score', better: 'higher' },
    echoesEasyNps: {
      name: 'Myriad Echoes (Easy) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    echoesMediumRaw: { name: 'Myriad Echoes (Medium) · raw score', unit: 'score', better: 'higher' },
    echoesMediumNps: {
      name: 'Myriad Echoes (Medium) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    echoesHardRaw: { name: 'Myriad Echoes (Hard) · raw score', unit: 'score', better: 'higher' },
    echoesHardNps: {
      name: 'Myriad Echoes (Hard) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    alchemistDefaultRaw: { name: 'The Alchemist’s Melody (Default) · raw score', unit: 'score', better: 'higher' },
    alchemistDefaultNps: {
      name: 'The Alchemist’s Melody (Default) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    phantomEasyRaw: { name: 'Phantom Soldiers (Easy) · raw score', unit: 'score', better: 'higher' },
    phantomEasyNps: {
      name: 'Phantom Soldiers (Easy) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    phantomMediumRaw: { name: 'Phantom Soldiers (Medium) · raw score', unit: 'score', better: 'higher' },
    phantomMediumNps: {
      name: 'Phantom Soldiers (Medium) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    phantomHardRaw: { name: 'Phantom Soldiers (Hard) · raw score', unit: 'score', better: 'higher' },
    phantomHardNps: {
      name: 'Phantom Soldiers (Hard) · normalized score',
      unit: 'score',
      note: 'Table 18 reports 50 runs per system and task.',
      better: 'higher',
    },
    nonTournamentRank: { name: 'Average rank across ten noncompetitive tasks', unit: 'score', better: 'lower' },
    tournamentRank: { name: 'Tournament rank', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const text = await fetchText(feed);
    check(text.includes('https://arxiv.org/abs/2508.04361'));
    const lines = text.split(/\r?\n/).map((s) => s.trim());
    check(
      lines.includes(
        '> 📊 *Scores normalized to Human Expert (100.0). Negative = below random baseline. Blasting uses Win Rate %.*',
      ),
    );
    const identities = indexBy(
      section(lines, '### Evaluated Models', ['Provider', 'Model', 'Video', 'Audio', 'Leaderboard Rank']),
      1,
    );
    const ranks = section(lines, '### 🥇 Overall Ranking', [
      'Rank',
      'Model',
      'Whispered',
      'Echoes',
      'Phantom',
      'Alchemist',
      'Blasting',
    ]);
    const raw = section(lines, '#### Non-PvP Tasks (10 Sub-tasks)', [
      'Model',
      'Whispered Pathfinding (Steps ↓)',
      '',
      '',
      'Myriad Echoes (Score ↑)',
      '',
      '',
      'Alchemist',
      'Phantom Soldiers (Score ↑)',
      '',
      '',
      'Avg. Rank',
    ]);
    const tournament = indexBy(
      section(lines, '#### Competitive Evaluation: Blasting Showdown (AI-vs-AI Tournament)', [
        'Model',
        'Wins / Total',
        'Win Rate (%)',
        'SD',
        'SEM (%)',
        'Rank',
      ]),
      0,
    );
    check(raw.shift()?.join('|') === '|Easy|Med.|Hard|Easy|Med.|Hard|Med.|Easy|Med.|Hard|');
    const perTask = indexBy(raw, 0);
    check(
      perTask.get('Human Expert')?.join('|') ===
        'Human Expert|5.2|8.3|15.6|3.70|2.50|2.60|87.66|100.0|99.60|98.50|-' &&
        perTask.get('Random Baseline')?.join('|') ===
          'Random Baseline|193.2|277.8|482.7|0.55|0.05|0.10|25.51|25.20|22.86|17.80|-',
    );
    perTask.delete('Human Expert');
    perTask.delete('Random Baseline');
    const models = indexBy(ranks, 1);
    check(models.get('Human Expert')?.join('|') === 'Ref|Human Expert|100.0|100.0|100.0|100.0|-');
    models.delete('Human Expert');
    check(models.size === identities.size && models.size === perTask.size && models.size === tournament.size);
    const seen = new Set<string>(),
      places = new Set<number>(),
      secondary = new Set<number>();
    let matched = 0;
    const out: LeaderboardRow[] = [];
    for (const [label, row] of models) {
      const info = identities.get(label),
        tasks = perTask.get(label),
        pvp = tournament.get(label);
      const score = position(row[0]);
      check(info && tasks && pvp && info[0] && info[2] === '✅' && info[3] === '✅' && info[4] === ordinal(score));
      check(!places.has(score) && score <= models.size);
      places.add(score);
      const extra = supplement.get(label);
      const model = extra?.model ?? label;
      const id = key(model);
      check(id && !seen.has(id));
      seen.add(id);
      const game = row.slice(2).map((s, i) => number(s, i === 4));
      const rawScores = tasks.slice(1).map((s) => number(s));
      check(rawScores.slice(0, 3).every((s) => s >= 0) && rawScores[10] >= 1 && rawScores[10] <= models.size);
      const rate = number(pvp[2], true),
        sd = number(pvp[3]),
        sem = number(pvp[4], true),
        place = position(pvp[5]);
      check(/^\d+ \/ [1-9]\d*$/.test(pvp[1]) && Math.abs(rate - game[4]) < 0.06 && sd >= 0 && sd <= 1);
      check(!secondary.has(place) && place <= models.size);
      secondary.add(place);
      const metrics: Record<string, number> = {};
      names.forEach((k, j) => {
        metrics[k] = game[j];
      });
      rawNames.forEach((k, j) => {
        metrics[k] = rawScores[j];
      });
      Object.assign(metrics, { blastingSd: Number(pvp[3] + 'e2'), blastingSe: sem, tournamentRank: place });
      if (extra) {
        const compact = [...game, ...rawScores, sd, sem];
        check(
          info[0] === extra.provider &&
            compact.length === extra.published.length &&
            compact.every((n, j) => n === extra.published[j]),
        );
        matched++;
        Object.assign(metrics, extra.details);
      }
      out.push({ model, score, metrics });
    }
    check(matched === supplement.size);
    return out;
  },
};
export default board;
