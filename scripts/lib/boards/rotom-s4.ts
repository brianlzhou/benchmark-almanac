import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { Cell } from '../html.ts';

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('Rotom Gen9 s4: ' + message);
}

export function s4Record(matrix: Pick<Cell, 'text'>[][], i: number, count: string) {
  let wins = 0, losses = 0;
  for (let j = 1; j < matrix.length; j++) {
    const value = matrix[i][j].text, other = matrix[j][i].text;
    if (i === j || value === '·') {
      check(i === j ? value === '' : other === '·', 'changed empty pairing');
      continue;
    }
    const pair = value.match(/^(\d+)–(\d+)$/);
    check(pair && other === pair[2] + '–' + pair[1], 'inconsistent head-to-head results');
    wins += Number(pair[1]);
    losses += Number(pair[2]);
  }
  const trials = wins + losses;
  check(trials > 0 && count === String(trials), 'inconsistent game count');
  return { wins, losses, trials };
}

// An earlier page put unrelated Own/Mirror counts next to the old s4 ratings.
// Only the 107-game head-to-head matrix reproduces the archived W/L records.
// Include the unranked bot in those totals but never rank it.
export function rotomS4(page: string, tables: Cell[][][], flags: string[]): LeaderboardRow[] {
  const [ladder, rules, matrix] = tables;
  check(tables.length === 3 && page.includes('Gen 9 OU · own teams · 107 rated games') &&
    page.includes('Rotom Gen9 Bench archived') && page.includes('Wins–losses of the row model against the column model.') &&
    rules.length === 2 && rules[1].map(c => c.text).join('|') ===
      's4|gen9ou|own (drafted)|all 6|1,024 tokens|2,048|ba3dda5d9965 · draft 63c78295eef1', 'changed rules or edition');
  const header = ladder[0]?.map(c => c.text).join('|');
  const direct = header === '#|Model|Rating (95% CI) 1|Games|W|L|Win rate|Fallback 2|Tokens / turn|Cost / game';
  check(ladder.length === 15 && flags.length === 14 && ladder.every(r => r.length === (direct ? 10 : 9)) &&
    (direct || header === '#|Model|Main (95% CI) 1|Mirror Elo|Own-Team Elo|Games (Own/Mirror)|Fallback 2|Tokens / turn|Cost / game') &&
    matrix.length === 15 && matrix.every(r => r.length === 15), 'changed table layout');
  const rows: LeaderboardRow[] = [];
  let total = 0;
  for (let i = 1; i < ladder.length; i++) {
    const c = ladder[i], model = c[1].attrs['data-value'];
    const href = c[1].html.match(/href="(\/models\/[a-z0-9_]+\/)"/)?.[1];
    const open = flags[i - 1].match(/\bdata-open="([01])"/)?.[1];
    const ranked = flags[i - 1].match(/\bdata-ranked="([01])"/)?.[1];
    check(href && open && ranked === (i === 14 ? '0' : '1') &&
      matrix[i][0].html.includes('href="' + href + '"') && matrix[i][0].text === model &&
      matrix[0][i].text === model, 'misaligned model or rank');
    const { wins, losses, trials } = s4Record(matrix, i, c[direct ? 3 : 5].attrs['data-value']);
    if (direct) {
      check([trials, wins, losses].every((n, j) => c[3 + j].text === String(n) && c[3 + j].attrs['data-value'] === String(n)) &&
        c[6].text === Math.round(100 * wins / trials) + '%', 'standings disagree with head-to-head results');
    }
    total += trials;
    if (ranked === '0') {
      check(href === '/models/random_ai/' && model === 'Chimps at the Zoo' && trials === 16 && !wins, 'changed control');
      continue;
    }
    const score = Number(c[2].attrs['data-value']);
    const interval = c[2].html.match(/title="95% interval (\d+)–(\d+)"/);
    const fixed = model === 'Bonsai 2 27B';
    check(c[0].text === String(i) && Number.isFinite(score) && c[2].text.split(' ')[0] === String(Math.round(score)) &&
      (fixed ? score === 1500 && c[2].html.includes('title="Fixed by definition"') && !interval :
        interval && Number(interval[1]) < score && Number(interval[2]) > score), 'bad rating or interval');
    const [fallback, tokens, cost] = c.slice(-3);
    check(/^\d+\.\d%$/.test(fallback.text) && /^(?:—|\d{1,3}(?:,\d{3})*)$/.test(tokens.text) &&
      /^(?:—|free|\$\d+\.\d{3})$/.test(cost.text), 'changed units');
    const metrics: Record<string, number> = {
      wins, losses, winRate: Math.round(100 * wins / trials), fallbackRate: Number(fallback.text.slice(0, -1)),
    };
    if (tokens.text !== '—') metrics.tokensPerTurn = Number(tokens.text.replaceAll(',', ''));
    rows.push({ model, score, low: interval ? Number(interval[1]) : undefined, high: interval ? Number(interval[2]) : undefined,
      trials, open: open === '1', cost: cost.text === '—' ? undefined : cost.text === 'free' ? 0 : Number(cost.text.slice(1)),
      link: 'https://rotomarena.org' + href, metrics });
  }
  check(rows.length === 13 && total === 214, 'incomplete s4 archive');
  // Pin every stored field. The current caption describes two ladders whose
  // arithmetic mean does not reproduce s4. Never compute a new score from them.
  const facts = rows.map(r => [r.model, r.score, r.low, r.high, r.trials, r.open, r.cost, r.link,
    r.metrics!.wins, r.metrics!.losses, r.metrics!.winRate, r.metrics!.fallbackRate, r.metrics!.tokensPerTurn]);
  check(createHash('sha256').update(JSON.stringify(facts)).digest('hex') ===
    '08de34b4e6b4f2a388e44a22d964c5e1b1d2521384e697a85c42637ad8173cde', 'historical measurements changed');
  return rows;
}
