// Jatin Ganhotra's patch comparisons are independent of the three SWE-Arena
// leaderboards at Queen's University. The publisher ranks entire submissions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureTable } from '../../src/lib/measure-tables.ts';
import { tables, text } from '../lib/html.ts';
import { notModel } from '../lib/not-models.ts';
import { fetchText } from '../lib/util.ts';

const id = 'swe-bench-arena';
const url = 'https://swebencharena.com/leaderboard';
const headings = ['Model', 'Rating', 'Wins', 'Losses', 'Ties', 'Win Rate', 'Total Comparisons'];
const pairs = ['Model Pair', 'Total Comparisons', 'Most Common Outcome', 'Consistency'];

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('Review SWE-Bench Arena ' + message);
}

function section(html: string, title: string, columns: string[]) {
  const found = tables(html);
  check(html.includes('aria-label="' + title + '"') && found.length === 1, title);
  const [head, ...body] = found[0].map(row => row.map(c => c.text));
  check(JSON.stringify(head) === JSON.stringify(columns), title + ' columns');
  check(body.length && body.every(row => row.length === columns.length && row.every(Boolean)), title + ' rows');
  return body;
}

function count(s: string) {
  check(/^(0|[1-9]\d*)$/.test(s) && Number.isSafeInteger(Number(s)), 'count');
  return Number(s);
}

function percent(s: string) {
  check(/^\d+\.\d%$/.test(s) && parseFloat(s) <= 100, 'percentage');
  return parseFloat(s);
}

function stat(name: string, unit: string, definition: string): MeasureColumn {
  return { name, definition, unit, kind: 'stat', better: null };
}

const comparisons = stat('Total comparisons', 'count', 'Number of blind patch comparisons, including ties.');

export function readPatchArena(page: string, retrieved: string) {
  // Timestamp belongs to an individual vote. Neither that timestamp nor the page's\n  // update time dates a submission or an aggregate rating.
  const end = page.indexOf('<h2>Recent Comparisons</h2>');
  check(end > 0, 'end of aggregate tables');
  const [intro, body, other] = page.slice(0, end).split('<h2>Overall Rankings</h2>');
  check(body && other === undefined && !intro.includes('<h2>') &&
    text(intro).includes('SWE-Bench-Arena Leaderboard') &&
    text(intro).includes('The rankings use the win rates from these comparisons.'), 'scope');
  const [ranking, pairing, extra] = body.split('<h2>Model Pairing Consistency</h2>');
  check(pairing && extra === undefined && !ranking.includes('<h2>') && !pairing.includes('<h2>'), 'sections');

  const rows: LeaderboardRow[] = [];
  const totals = new Map<string, { wins: number; losses: number; ties: number; total: number }>();
  let human: number[] | undefined;
  let won = 0, lost = 0, tied = 0;
  for (const [model, rating, w, l, t, rate, n] of section(ranking, 'Overall Rankings', headings)) {
    check(!totals.has(model) && (model === 'Human' || !notModel(model)), 'participant');
    const wins = count(w), losses = count(l), ties = count(t), total = count(n);
    const score = Number(rating), winRate = percent(rate);
    check(total > 0 && total === wins + losses + ties, 'comparison total');
    // The board prints both numbers independently to one decimal place.
    check(/^\d+\.\d$/.test(rating) && Math.abs(score - 1000 * wins / total) <= 0.05000001 &&
      Math.abs(winRate - 100 * wins / total) <= 0.05000001, 'win rate or rating scale');
    won += wins;
    lost += losses;
    tied += ties;
    totals.set(model, { wins, losses, ties, total });
    if (model === 'Human') {
      human = [score, wins, losses, ties, winRate, total];
    } else {
      rows.push({ model, harness: model, score, metrics: { wins, losses, ties, winRate, comparisons: total } });
    }
  }
  check(human && rows.length >= 19 && won === lost && tied % 2 === 0, 'field or vote totals');

  const seen = new Set<string>();
  const used = new Map<string, number>();
  const pairRows = section(pairing, 'Model Pairing Consistency', pairs).map(([label, n, outcome, rate]) => {
    const [a, b, rest] = label.split(' vs ');
    check(rest === undefined && a !== b && totals.has(a) && totals.has(b), 'pair members');
    const key = JSON.stringify([a, b].sort());
    check(!seen.has(key) && [a, b, 'Tie'].includes(outcome), 'pair or outcome');
    seen.add(key);
    const total = count(n), consistency = percent(rate);
    const most = Math.round(consistency * total / 100);
    const first = totals.get(a)!, second = totals.get(b)!;
    const possible = outcome === 'Tie' ? Math.min(first.ties, second.ties) :
      outcome === a ? Math.min(first.wins, second.losses) : Math.min(first.losses, second.wins);
    check(total >= 2 && most * 3 >= total && most <= possible &&
      Math.abs(100 * most / total - consistency) <= 0.05000001, 'pair consistency');
    for (const name of [a, b]) {
      const appearances = (used.get(name) ?? 0) + total;
      check(appearances <= totals.get(name)!.total, 'pair count');
      used.set(name, appearances);
    }
    return { label, setting: 'Most common outcome · ' + outcome, values: [total, consistency] };
  });
  check(pairRows.length >= 2, 'missing pair');
  const support: MeasureTable[] = [
    {
      key: 'human', title: 'Human patches', source: url, locator: 'Overall Rankings, Human', retrieved,
      condition: 'Reviewers see patches without author names. This row groups the human submissions.',
      descriptive: true,
      columns: [
        stat('Rating', 'rating', 'The published rating uses 1,000 times the share of comparisons won.'),
        stat('Wins', 'count', 'Comparisons where the reviewer chose the human patch.'),
        stat('Losses', 'count', 'Comparisons where the reviewer chose the other patch.'),
        stat('Ties', 'count', 'Comparisons where the reviewer recorded a tie.'),
        stat('Win rate', '%', 'Wins as a share of all comparisons, including ties.'), comparisons,
      ],
      rows: [{ label: 'Human', values: human }],
    },
    {
      key: 'pairing', title: 'Agreement across repeated pairings', source: url,
      locator: 'Model Pairing Consistency', retrieved, descriptive: true,
      condition: 'Each row shows the most common outcome that the board reports for a pair. Several outcomes can be equally frequent.',
      columns: [comparisons, stat('Consistency', '%', 'Share of comparisons with the most common outcome for this pair.')],
      rows: pairRows,
    },
  ];
  return { rows, tables: { [id]: support } };
}

async function snapshot(_resolve: (name: string) => string | undefined, retrieved: string) {
  return readPatchArena(await fetchText(url), retrieved);
}

const board: Leaderboard = {
  benchmark: id, url, feed: url,
  terms: 'The publisher makes the aggregate tables public and allows crawlers on the leaderboard.',
  headline: 'The rating is 1,000 times the share of comparisons won. Ties count toward the total. Some systems have just one comparison.',
  aliasesOnly: true, harnesses: 'system', retainParticipants: true,
  stats: {
    wins: { name: 'Wins', unit: 'count' },
    losses: { name: 'Losses', unit: 'count' },
    ties: { name: 'Ties', unit: 'count' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    comparisons: { name: 'Total comparisons', unit: 'count' },
  },
  fetchWithTables: snapshot,
  async fetch() { return (await snapshot(() => undefined, new Date().toISOString().slice(0, 10))).rows; },
};
export default board;
