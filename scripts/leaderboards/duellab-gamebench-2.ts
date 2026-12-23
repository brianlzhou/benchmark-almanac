// DuelLab GameBench 2 standings score with separate ranked and pending settings. Cost per generated player is retained as its own metric, not cost per game.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';

const FEED = "https://benchmarks.duellab.org/";
// Undated API families do not identify a snapshot. Keep these as unlisted entries.
const identity = (name: string) => /^(?:GPT[ -]?4o(?:[ -]?mini)?|GPT[ -]?4(?:[ -]?Turbo)?|GPT-3[.-]5(?:-Turbo)?|ChatGPT|Gemini[ -]1[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]0[ -]Flash|Claude[ -]?3[.-]5[ -]Sonnet|DeepSeek[ -](?:R1|V3))$/i.test(name) ? `${name} (snapshot unspecified)` : name;
const board: Leaderboard = {
  benchmark: "duellab-gamebench-2",
  url: "https://benchmarks.duellab.org/",
  feed: FEED,
  headline: "DuelLab lists each reasoning setting separately. Ranked scores cover the reference field. Pending scores are provisional.",
  terms: "Public results published by the benchmark authors at benchmarks.duellab.org; retain source attribution and follow the upstream terms.",
  aliases: {},
  stats: {
    costPerPlayer: { name: 'Cost per player', unit: 'usd', better: 'lower' },
    strength: { name: 'Strength', unit: 'score', better: 'higher' },
    best: { name: 'Best score', unit: 'score', better: 'higher' },
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    draws: { name: 'Draws', unit: 'count' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    opponentCoverage: { name: 'Opponents played', unit: '%', better: 'higher' },
    pricedRuns: { name: 'Priced generation runs', unit: 'count' },
    firstTry: { name: 'Programs working on first try', unit: '%', better: 'higher' },
    afterRepair: { name: 'Programs working after repair', unit: '%' },
    failed: { name: 'Failed programs', unit: '%', better: 'lower' },
    testedPrograms: { name: 'Tested programs', unit: 'count' },
  },

  async fetch() {
    const page = await fetchText(FEED);
    const rest = await fetchText(FEED + continuation);
    return duelRows(page, JSON.parse(rest));
  },
};

// The server renders only the first 100 ranked settings. The continuation
// contains the other standings and one non-model reference row.
const continuation = 'leaderboard-rows/reasoning-variants.json';
function assertBoard(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('DuelLab: ' + reason);
}

export function duelRows(page: string, more: {
  public_release_id: string; schema_version: number; leaderboard: string; inline_rows: number; rows_html: string;
}): LeaderboardRow[] {
  const find = (id: string) => {
    const matches = [...page.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].filter(m => m[0].startsWith('<table id="' + id + '"'));
    assertBoard(matches.length === 1, 'missing or repeated standings');
    return matches[0][0];
  };
  const displayed = find('leaderboard-detailed-table');
  const pending = find('leaderboard-unranked-table');
  const attr = (tag: string, name: string) => tag.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];
  const header = displayed.slice(0, displayed.indexOf('>'));
  const release = attr(header, 'data-row-source-release');
  assertBoard(release && /^gb2-\d{8}-[a-f0-9]{12}$/.test(release) && release === more.public_release_id &&
    more.schema_version === 1 && more.leaderboard === 'reasoning-variants' && typeof more.rows_html === 'string' &&
    attr(header, 'data-row-source') === continuation, 'release or continuation changed');
  const ranked = Number(attr(header, 'data-row-ranked-count'));
  const total = Number(attr(header, 'data-row-total'));
  const provisional = Number(text(page.match(/<h2\b[^>]*id="unranked-title"[^>]*>[\s\S]*?<\/h2>/)?.[0] ?? '')
    .match(/^Not ranked \((\d+)\)$/)?.[1]);
  const trs = (s: string) => [...s.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map(m => m[0]);
  const [columns, ...first] = trs(displayed), rest = trs(more.rows_html);
  const [pendingColumns, ...unranked] = trs(pending);
  assertBoard(first.length === more.inline_rows && first.length === 100 && total === ranked + 1 &&
    total === first.length + rest.length && ranked >= 366 && attr(header, 'data-row-partial-count') === '0' &&
    provisional >= 27 && provisional === unranked.length, 'incomplete standings');
  const ids = new Set<string>();
  const all: string[] = [];
  function check(row: string, status: string, rank: string) {
    const tag = row.slice(0, row.indexOf('>'));
    const id = attr(tag, 'data-public-row-id') ?? '';
    const slug = id.match(/^publication-row\.v1:mixed:([a-z0-9-]+):[a-f0-9]{16}$/)?.[1];
    assertBoard(slug && row.includes('href="model-' + slug + '"') && !ids.has(id) &&
      attr(tag, 'data-ranking-status') === status && attr(tag, 'data-official-rank') === rank, 'identity, status or rank changed');
    ids.add(id);
  }
  for (const row of [...first, ...rest]) {
    if (row.includes('data-ranking-status="reference"')) {
      assertBoard(row.includes('data-row-label="Prompt example"') && !row.includes('data-public-row-id='), 'reference changed');
      continue;
    }
    check(row, 'ranked', String(all.length + 1));
    all.push(row);
  }
  for (const row of unranked) check(row, 'provisional', '');
  assertBoard(all.length === ranked, 'rank gap');
  const html = '<table>' + columns + all.join('') + '</table><table>' + pendingColumns + unranked.join('') + '</table>';
  const out: LeaderboardRow[] = [];
  for (const t of tables(html)) {
    const head = t[0]?.map(c => c.text) ?? [];
    const mi = head.indexOf('Model'), si = head.indexOf('Score') >= 0 ? head.indexOf('Score') : head.indexOf('Score so far');
    assertBoard(mi >= 0 && si >= 0 && head.includes('Reasoning') &&
        (!head.includes('Score so far') || head.includes('Why not ranked')), 'standings headers');
    for (const r of t.slice(1)) {
      const score = Number(r[si]?.text);
      assertBoard(r.length === head.length && r[mi]?.text && r[head.indexOf('Reasoning')]?.text &&
        r[si]?.text && Number.isFinite(score) && score >= 0 && score <= 100, 'invalid entry');
      const metrics: Record<string, number> = {};
      for (const [key, label] of [['costPerPlayer','Cost / player'],['strength','Strength'],['best','Best']]) { const v = num(r[head.indexOf(label)]?.text); if (v !== undefined) metrics[key] = v; }
      const byGame = r[head.indexOf('By game')]?.html.match(/aria-label="Per-game scores: ([^"]+)"/)?.[1] ?? '';
      for (const m of byGame.matchAll(/(GB2-\d+):\s*([\d.]+)/g)) {
        metrics[m[1]] = Number(m[2]);
        (board.parts ??= {})[m[1]] = { name: m[1], group: 'Game' };
      }
      const wdl = r[head.indexOf('W / D / L')]?.text.match(/([\d,]+)\s*\/\s*([\d,]+)\s*\/\s*([\d,]+)/);
      if (wdl) ['wins','draws','losses'].forEach((key, i) => { metrics[key] = Number(wdl[i + 1].replace(/,/g, '')); });
      const coverage = r[head.indexOf('Opponents played')]?.attrs['data-coverage'];
      if (head.includes('Opponents played')) {
        if (!coverage?.trim() || !Number.isFinite(Number(coverage)) || +coverage < 0 || +coverage > 1)
          throw new Error('DuelLab opponent coverage changed');
        metrics.opponentCoverage = Number(coverage) * 100;
      }
      const costText = r[head.indexOf('Cost / player')]?.html ?? '';
      const observed = costText.match(/Based on (\d+) observed generation/);
      const totalCost = costText.match(/total for recorded runs \$([\d.,]+)/i);
      if (observed) metrics.pricedRuns = Number(observed[1]);
      if (totalCost) metrics.totalCost = Number(totalCost[1].replace(/,/g, ''));
      const codegen = r[head.indexOf('Codegen')]?.html.match(/([\d.]+)% worked first try, ([\d.]+)% worked after repair or resend, ([\d.]+)% failed across n=(\d+)/);
      if (codegen) ['firstTry','afterRepair','failed','testedPrograms'].forEach((key, i) => { metrics[key] = Number(codegen[i + 1]); });
      const link = r[mi].html.match(/href="(model-[^"]+)"/)?.[1];
      assertBoard(link && (head.includes('Score so far') ? !!r[head.indexOf('Why not ranked')]?.text :
        Object.keys(board.stats!).every(key => Number.isFinite(metrics[key]))), 'incomplete entry');
      out.push({link: new URL(link, FEED).href, model: identity(r[mi].text), score, setting: [head.includes('Score so far') ? 'pending' : 'ranked', r[head.indexOf('Reasoning')]?.text, r[head.indexOf('Why not ranked')]?.text].filter(Boolean).join('; '), metrics});
    }
  }
  assertBoard(out.length === ranked + provisional &&
    new Set(out.map(r => JSON.stringify([r.model, r.setting]))).size === out.length, 'duplicate or missing settings');
  return out;
}
export default board;
