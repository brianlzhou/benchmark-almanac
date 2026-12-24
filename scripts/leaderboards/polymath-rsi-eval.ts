// Polymath computes the displayed Elo ratings in the browser. Read the published
// labels, including the separately fitted category ratings. Never refit from trials.
import { chromium } from 'playwright-core';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, slug } from '../lib/util.ts';

const url = 'https://rsieval.ai/';
const bundle = url + 'assets/app.js';
const stages = [
  ['overall', 'Overall', 25], ['pretraining', 'Pre-training', 5],
  ['posttraining', 'Post-training', 8], ['inference', 'Model inference', 12],
] as const;
const roster: Record<string, [string, string]> = {
  'GPT-6.3 Astra': ['Codex', 'Max'], 'GPT-6.2 Sol': ['Codex', 'Max'],
  'Claude Opus 5.5': ['Claude Code', 'Max'], 'Claude Fable 5.2': ['Claude Code', 'Max'],
  'Gemini 4 Carbon': ['Antigravity', 'High'], 'Gemini 4 Neon': ['Antigravity', 'Xhigh'],
  'DeepSeek V4.1 Flash': ['Claude Code', 'Max'], 'GLM-5.4': ['Claude Code', 'Max'],
  'MiniMax M4': ['Claude Code', 'Max'], 'Kimi K3.1 Pro': ['Kimi Code', 'Max'],
};
const names = Object.keys(roster);
type Panel = { key: string; notes: string[]; ranking: string[]; chart: string[] };
type Rate = { model: string; mean: string; tasks: string[] };
export type PolymathReport = {
  panels: Panel[];
  capabilities: string[];
  groups: { key: string; label: string; rates: Rate[] }[];
  opponents: { name: string; elo: string; rates: string[] }[];
};
function check(ok: unknown, where: string): asserts ok {
  if (!ok) throw new Error('Polymath RSI-Eval: ' + where);
}

// Only two public responses are needed to render all four tabs and the aggregate charts.
// Serve the fetched copies inside a fresh browser. Do not load task pages or trajectories.
export async function capturePolymath(html: string, script: string): Promise<PolymathReport> {
  check(html.includes('RSI-Eval · Polymath') && html.includes('src="./assets/app.js"') &&
    html.includes('10 models across 25 tasks'), 'unexpected homepage');
  const browser = await chromium.launch({
    channel: 'chrome', headless: true, chromiumSandbox: true, args: ['--disable-background-networking'],
  });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', acceptDownloads: false });
    page.setDefaultTimeout(8000);
    await page.route('**/*', route => {
      const req = route.request();
      if (req.method() !== 'GET') return route.abort();
      if (req.url() === url && req.resourceType() === 'document') {
        return route.fulfill({ contentType: 'text/html', body: html, headers: {
          'Content-Security-Policy': "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'",
        } });
      }
      if (req.url() === bundle && req.resourceType() === 'script') {
        return route.fulfill({ contentType: 'application/javascript', body: script });
      }
      return route.abort();
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const board = page.locator('#leaderboard');
    await board.locator('.ranking button').first().waitFor({ state: 'attached' });
    check(await board.locator('[role=tab]').count() === stages.length &&
      (await page.locator('#scoring').textContent())?.includes('Bradley–Terry') &&
      (await page.locator('#capabilities').textContent())?.includes('centered at 1500'), 'rating method changed');
    const panels: Panel[] = [];
    for (const [key, title] of stages) {
      const tab = board.locator('[role=tab][data-stage="' + key + '"]');
      check((await tab.textContent())?.trim() === title, 'category label changed');
      await tab.click();
      check(await tab.getAttribute('aria-selected') === 'true', 'tab selection failed');
      panels.push({
        key, notes: (await board.locator('.note span').allTextContents()).map(t => t.trim()),
        ranking: await board.locator('.ranking button').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label') ?? '')),
        chart: await board.locator('button:not(.resultLine)[aria-label*="Elo"]').evaluateAll(bs => bs.map(b => b.getAttribute('aria-label') ?? '')),
      });
    }
    const capabilities = await page.locator('#capabilities .lineNames button').allTextContents();
    const groups = await page.locator('#categories article').evaluateAll(cards => cards.map(card => ({
      key: card.getAttribute('data-stage') ?? '', label: card.querySelector('ol')?.getAttribute('aria-label') ?? '',
      rates: Array.from(card.querySelectorAll('ol li'), li => ({
        model: li.querySelector('.model')?.getAttribute('title') ?? '',
        mean: li.querySelector('b')?.getAttribute('title') ?? '',
        tasks: Array.from(li.querySelectorAll('.rateLine i'), dot => dot.getAttribute('title') ?? ''),
      })),
    })));
    const first = page.locator('#scoring select[aria-label="First model"]');
    const second = page.locator('#scoring select[aria-label="Second model"]');
    const opponents = [];
    for (const name of names) {
      // The two selectors cannot show the same model. A disabled option would time out.
      if (await second.locator('option:checked').textContent() === name) {
        const alternate = await second.locator('option:not(:checked):enabled').first().getAttribute('value');
        check(alternate, 'no alternate opponent');
        await second.selectOption(alternate);
      }
      await first.selectOption({ label: name });
      opponents.push(await page.locator('#scoring .modelCells').evaluate(el => ({
        name: el.parentElement?.lastElementChild?.textContent ?? '',
        elo: el.nextElementSibling?.textContent ?? '',
        rates: Array.from(el.querySelectorAll('button'), b => b.getAttribute('aria-label') ?? ''),
      })));
    }
    return { panels, capabilities, groups, opponents };
  } finally { await browser.close(); }
}

const rankLabel = /^Rank (\d+), ([^,]+), ([^,]+), (\w+) effort, (\d+) Elo(?:, 95% interval (\d+) to (\d+))?, \$(\d+\.\d{2}) per trial\. Trace model\.$/;
function percentage(label: string, prefix: string) {
  const raw = label.slice(prefix.length);
  check(label.startsWith(prefix) && /^(?:100|[1-9]?\d)%$/.test(raw), 'invalid win rate for ' + prefix);
  return Number(raw.slice(0, -1));
}

export function readPolymath(report: PolymathReport) {
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower' },
    costPerTrial: { name: 'Cost per trial', unit: 'usd', better: 'lower' },
  };
  const rows = new Map<string, LeaderboardRow>();
  const expected = new Map(names.map(name => [name, [] as string[]]));
  check(report.panels.length === 4 && report.groups.length === 3 && report.capabilities.length === names.length &&
    report.opponents.length === names.length, 'incomplete result panels');
  for (const [key, title, n] of stages) {
    const panel = report.panels.find(p => p.key === key);
    const all = key === 'overall';
    check(panel && panel.ranking.length === names.length && panel.chart.length === names.length &&
      panel.notes.join('|') === ['Elo', '1500 = average model', all ? '95% interval' : 'Too few tasks for intervals', n + ' tasks'].join('|'),
      'incomplete or changed ' + title + ' panel');
    if (!all) {
      parts[key] = { name: title, group: 'Category Elo', unit: 'elo', note: 'Independent Elo fit over ' + n + ' tasks.' };
      stats[key + 'Rank'] = { name: title + ' rank', unit: 'count', better: 'lower' };
      stats[key + 'Cost'] = { name: title + ' cost per trial', unit: 'usd', better: 'lower' };
      stats[key + 'Rate'] = { name: title + ' average win rate', unit: '%', better: 'higher' };
    }
    const seen = new Set<string>();
    let previous = Infinity, sum = 0;
    for (const [i, label] of panel.ranking.entries()) {
      const match = rankLabel.exec(label);
      check(match, 'unrecognized rank label in ' + title);
      const [, rank, model, harness, effort, raw, low, high, cost] = match;
      const score = Number(raw);
      check(Number(rank) === i + 1 && !seen.has(model) && Object.hasOwn(roster, model) &&
        roster[model][0] === harness && roster[model][1] === effort && Number.isSafeInteger(score) && score > 0 &&
        score <= previous && Number.isFinite(Number(cost)) && Number(cost) > 0, 'rank or identity changed for ' + model);
      seen.add(model);
      previous = score;
      sum += score;
      const point = model + ', ' + raw + ' Elo, $' + cost + ' per trial';
      check(panel.chart.filter(x => x === point || x === point + ', Pareto frontier').length === 1,
        'score or cost disagrees with chart for ' + model);
      if (all) {
        check(Number.isSafeInteger(Number(low)) && Number.isSafeInteger(Number(high)) && Number(low) <= score && Number(high) >= score,
          'missing or inverted overall interval for ' + model);
        rows.set(model, { model, harness, setting: effort.toLowerCase(), score, low: Number(low), high: Number(high),
          metrics: { publishedRank: i + 1, costPerTrial: Number(cost) }, preserveSourceNumbers: true });
      } else {
        check(!low && !high, 'unexpected category interval');
        Object.assign(rows.get(model)!.metrics!, { [key]: score, [key + 'Rank']: i + 1, [key + 'Cost']: Number(cost) });
        expected.get(model)!.push(title + ' rank ' + rank + ', Elo ' + raw);
      }
    }
    // Each displayed rating rounds to an integer after independent centering.
    check(Math.abs(sum - 1500 * names.length) <= names.length / 2, 'Elo center changed for ' + title);
  }
  for (const [model, labels] of expected) {
    check(report.capabilities.includes(model + labels.join('. ')), 'capability chart disagrees for ' + model);
  }
  const taskNames = new Set<string>();
  for (const [key, title, n] of stages) {
    if (key === 'overall') continue;
    const group = report.groups.find(g => g.key === key);
    check(group?.label === 'Average win rate in ' + title && group.rates.length === names.length, 'missing ' + title + ' win rates');
    const needed = new Set(names);
    const taskKeys = new Set<string>();
    for (const r of group.rates) {
      check(needed.delete(r.model) && r.tasks.length === n, 'unexpected category row for ' + r.model);
      const m = rows.get(r.model)!.metrics!;
      const mean = percentage(r.mean, r.model + ': ');
      m[key + 'Rate'] = mean;
      let sum = 0;
      for (const label of r.tasks) {
        const task = label.slice((r.model + ', ').length, label.lastIndexOf(': '));
        const k = 'task-' + slug(task);
        check(task && !Object.hasOwn(m, k) && (!parts[k] || parts[k].name === task), 'ambiguous task label');
        parts[k] = { name: task, unit: '%', group: title + ' win rate', better: 'higher' };
        taskKeys.add(k);
        taskNames.add(k);
        m[k] = percentage(label, r.model + ', ' + task + ': ');
        sum += m[k];
      }
      // The task labels and the published mean both round independently.
      check(Math.abs(sum / n - mean) <= 1, 'category average disagrees for ' + r.model);
    }
    check(taskKeys.size === n, 'inconsistent tasks for ' + title);
    for (const k of taskKeys) {
      const sum = [...rows.values()].reduce((a, r) => a + r.metrics![k], 0);
      check(Math.abs(sum - names.length * 50) <= names.length / 2, 'task comparison totals changed for ' + k);
    }
  }
  check(taskNames.size === 25, 'task coverage changed');
  const remaining = new Set(names);
  for (const group of report.opponents) {
    const model = group.name.slice('Elo for '.length);
    const row = rows.get(model);
    check(group.name === 'Elo for ' + model && row?.metrics && remaining.delete(model) &&
      group.elo === String(row.score) && group.rates.length === names.length - 1, 'opponent panel mismatch for ' + model);
    for (const other of names) {
      if (model === other) continue;
      const label = group.rates.find(v => v.startsWith(other + ', '));
      check(label, 'missing opponent ' + other);
      const k = 'vs-' + slug(other);
      stats[k] = { name: 'Win rate against ' + other, unit: '%', better: 'higher', note: 'Mean over 25 tasks as shown by Polymath.' };
      row.metrics[k] = percentage(label, other + ', ');
      const reverse = rows.get(other)!.metrics!['vs-' + slug(model)];
      check(reverse === undefined || Math.abs(reverse + row.metrics[k] - 100) <= 1, 'opponent win rates disagree');
    }
  }
  return { rows: [...rows.values()], parts, stats };
}

const board: Leaderboard = {
  benchmark: 'polymath-rsi-eval', url, feed: url + ' and ' + bundle + ' (published charts)',
  terms: 'Polymath publishes aggregate ratings and comparison charts on its public RSI-Eval page.',
  reference: ['Codex', 'Antigravity', 'Claude Code', 'Kimi Code'], partsFromFeed: true,
  chart: { title: 'Performance vs. cost',
    x: { key: 'costPerTrial', label: 'Cost per trial', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Overall Elo', unit: 'elo', better: 'higher' },
  },
  async fetch() {
    const [html, script] = await Promise.all([fetchText(url), fetchText(bundle)]);
    const { rows, parts, stats } = readPolymath(await capturePolymath(html, script));
    board.parts = parts;
    board.stats = stats;
    return rows;
  },
};
export default board;
