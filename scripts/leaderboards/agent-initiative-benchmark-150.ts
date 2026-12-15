// Deepnote runs three variants of each of 50 situations. Do not merge this edition
// with the historical 50-run board. All inputs below are visible in the public charts.
import { createHash } from 'node:crypto';
import { chromium, type Page, type Frame } from 'playwright-core';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const app = 'https://deepnote.com/apps/Agent-Initiative-Benchmark-';
const feed = app + 'Results-table-0b9d7aec-4c13-4e0b-b99d-3b32d3e364a1/';
const average = app + 'Average-score-f3cefa2c-31e4-4092-99e9-9817aab6e747/';
const resources = app + 'Resource-use-bee1975a-11bd-4366-84a0-48c60c1bd578/';
const headers = ['#', 'MODEL', 'SCORE', '10 / 10', '0 / 10', 'HELPED', 'STAYED SILENT', 'TIME', 'COST / TASK', 'TOOL CALLS'];
const setting = 'High reasoning, 50 situations × 3 variants, 180 seconds of model response time, two judges';
const harness = 'Deepnote Agent Initiative Benchmark';
// Published counts in the Scores by task type menu. They sum to 150 runs per model.
const counts: Record<string, number> = { Analyze: 24, Diagnose: 18, Coordinate: 18, Decide: 18, Find: 15, Guard: 18, Explain: 18, Verify: 21 };
const taskOrder = ['Decide', 'Coordinate', 'Find', 'Diagnose', 'Verify', 'Analyze', 'Guard', 'Explain'];
const parts = Object.fromEntries(Object.entries(counts).map(([name, n]) => [
  'task' + name, { name, group: 'Task type', note: 'Mean judge score across ' + n + ' runs.' },
]));
const reviewed = new Set([
  'GPT-6 Astra', 'GPT-6.1 Sol', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'GPT-6.1 Terra', 'Claude Fable 5.2',
  'Claude Opus 5.5', 'Claude Fable 5.1', 'Claude Sonnet 5.5', 'DeepSeek V4.1 Flash', 'GPT-6 Luna',
  'Claude Haiku 5.5', 'Mistral Large 4', 'Gemini 4 Argon', 'Grok 4.7',
]);
const expected = '520c3395825fc0cb77f60437046829cee440020a21b9eb88c43f27bb8e28caae';

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Deepnote 150: ' + what);
}

function value(s: string, pattern: RegExp, upper: number): number {
  check(typeof s === 'string' && pattern.test(s) && Number(s) <= upper, 'invalid number or precision');
  return Number(s);
}
const integer = (s: string, upper: number) => value(s, /^(?:0|[1-9]\d{0,2})$/, upper);
const tenth = (s: string, upper = 1000) => value(s, /^(?:0|[1-9]\d*)\.\d$/, upper);
const scoreOf = (s: string) => value(s, /^(?:\d\.\d{2}|10\.00)$/, 10);

function delivery(raw: string, expected: number) {
  const [num, den, ...tail] = raw.split('/');
  check(!tail.length && den === String(expected), 'changed delivery denominator');
  return integer(num, expected);
}

function seconds(raw: string) {
  const m = raw.match(/^(?:([1-3]) min )?(0|[1-9]\d?) s$/);
  check(m, 'unknown time format');
  const time = (m[1] ? Number(m[1]) * 60 : 0) + integer(m[2], 59);
  check(time > 0 && time <= 180, 'time outside response budget');
  return time;
}

function price(raw: string, card: string) {
  check(raw.startsWith('$') && card.startsWith('$'), 'missing dollar unit');
  const table = value(raw.slice(1), /^\d+\.\d{2,4}$/, 100);
  const detail = value(card.slice(1), /^\d+\.\d{3}$/, 100);
  const digits = raw.split('.')[1].length;
  // The card has more precision for Fable 5.1 and the table has more for Luna.
  const chosen = digits < 3 ? detail : table;
  check(chosen > 0 && Math.abs(table - detail) <= 0.5 * 10 ** -Math.min(digits, 3) + 1e-10, 'conflicting costs');
  if (digits === 3) check(table === detail, 'conflicting costs at the same precision');
  return chosen;
}

function distribution(label: string, model: string): Record<string, number> {
  check(label.startsWith(model + ' — '), 'resource chart model mismatch');
  const raw = label.slice(model.length + 3);
  const p = raw.match(/^Response time \(s\): median ([\d.]+) s, 90th percentile ([\d.]+) s; Cost \/ task \(USD, log\): median \$([\d.]+), 90th percentile \$([\d.]+); Tool calls \/ task: median ([\d.]+), 90th percentile ([\d.]+)$/);
  check(p, 'changed resource labels');
  const responseMedian = tenth(p[1], 180), responseP90 = tenth(p[2], 180);
  const costMedian = value(p[3], /^\d+\.\d{3,4}$/, 100), costP90 = value(p[4], /^\d+\.\d{3,4}$/, 100);
  const toolCallsMedian = tenth(p[5]), toolCallsP90 = tenth(p[6]);
  check(responseMedian > 0 && responseMedian <= responseP90 && costMedian > 0 && costMedian <= costP90
    && toolCallsMedian <= toolCallsP90, 'inconsistent resource percentiles');
  return { responseMedian, responseP90, costMedian, costP90, toolCallsMedian, toolCallsP90 };
}

function tableModels(table: string[][]): string[] {
  check(table.length >= reviewed.size + 1 && table.length <= 101 && table[0].join('|') === headers.join('|'), 'unexpected results table');
  const models = new Set<string>();
  let prior = 10;
  for (const r of table.slice(1)) {
    const model = r[1];
    check(r.length === headers.length && r[0] === String(models.size + 1), 'changed position or row width');
    check(/^[A-Za-z0-9][A-Za-z0-9.+ _()-]{1,89}$/.test(model) && model === model.trim()
      && !/^(?:human|random|oracle|average|chance|baseline)\b/i.test(model) && !models.has(model), 'invalid or repeated model');
    const score = scoreOf(r[2]);
    check(score <= prior, 'score order changed');
    prior = score;
    models.add(model);
  }
  for (const model of reviewed) check(models.has(model), 'reviewed model missing');
  return [...models];
}

// Published table cells, visible hover cards and accessible SVG labels. Never inspect application state.
export function deepnoteRows(table: string[][], cards: Record<string, string>, resourceLabels: string[]): LeaderboardRow[] {
  const models = tableModels(table);
  check(Object.keys(cards).length === models.length && resourceLabels.length === models.length * 2, 'incomplete model coverage');
  const resourceByModel = new Map<string, string>();
  for (let j = 0; j < resourceLabels.length; j += 2) {
    const tag = resourceLabels[j];
    check(tag.endsWith(' resource use'), 'missing resource label');
    const name = tag.slice(0, -' resource use'.length);
    check(models.includes(name) && !resourceByModel.has(name), 'unknown or duplicate resource series');
    resourceByModel.set(name, resourceLabels[j + 1]);
  }
  const pins: string[] = [];
  const result: LeaderboardRow[] = [];
  for (const [index, model] of models.entries()) {
    const r = table[index + 1];
    check(Object.hasOwn(cards, model) && typeof cards[model] === 'string', 'model detail missing');
    const c = cards[model].split(/\r?\n/).map(t => t.trim());
    const label = resourceByModel.get(model);
    check(label && c.length === 34 && c[0] && c[1] === model && c[2] === r[2] + ' / 10', 'wrong model or score in details');
    check(c[4] === 'Mean cost / task' && c[6] === 'Mean response' && c[8] === 'Mean tool calls' && c[10] === 'Perfect / zero'
      && c[12] === 'BEHAVIOR' && c[13] === 'Sent When Needed' && c[15] === 'Silent When Needed'
      && c[17] === 'SCORE BY TASK TYPE', 'unexpected card labels');
    check(c[9] === r[9] && c[11] === r[3] + ' / ' + r[4] && c[14] === r[5] && c[16] === r[6], 'table and card disagree');
    const interval = c[3].match(/^95% interval ([\d.]+) – ([\d.]+)$/);
    check(interval, 'missing 95% interval');
    const score = scoreOf(r[2]), low = scoreOf(interval[1]), high = scoreOf(interval[2]);
    check(low < score && score < high, 'invalid interval');
    const perfectRuns = integer(r[3], 150), zeroRuns = integer(r[4], 150);
    check(perfectRuns + zeroRuns <= 150, 'contradictory run counts');
    const cost = price(r[8], c[5]);
    check(c[7].endsWith(' s'), 'missing response time unit');
    const modelResponseSeconds = tenth(c[7].slice(0, -2), 180);
    // Deepnote renders means independently to tenths and whole seconds (157.5 and 157 for Gemini 4 Argon).
    check(modelResponseSeconds > 0 && Math.abs(modelResponseSeconds - seconds(r[7])) <= 0.5000001, 'conflicting response times');
    const metrics: Record<string, number> = {
      perfectRuns, zeroRuns, helpsSent: delivery(r[5], 120), stayedSilent: delivery(r[6], 30),
      modelResponseSeconds, toolCallsPerRun: tenth(r[9]), publishedPosition: index + 1,
      helpRequiredRuns: 120, silenceRequiredRuns: 30, ...distribution(label, model),
    };
    let weighted = 0;
    for (const [j, name] of taskOrder.entries()) {
      check(c[18 + 2 * j] === name, 'changed task labels');
      const taskScore = scoreOf(c[19 + 2 * j]);
      metrics['task' + name] = taskScore;
      weighted += counts[name] * taskScore;
    }
    check(Math.abs(weighted / 150 - score) <= 0.0100001, 'task results incompatible with headline');
    // Rank can change as new entries arrive. All previously reviewed scores and configurations must survive.
    if (reviewed.has(model)) pins.push(JSON.stringify([r.slice(1), c, label]));
    result.push({ model, setting, harness, score, cost, metrics, link: feed, low, high });
  }
  check(createHash('sha256').update(pins.sort().join('\n')).digest('hex') === expected, 'reviewed results changed');
  return result;
}

// The public results app presents one visible line per cell, with a # and MODEL header.
export function deepnoteTable(text: string): string[][] {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const starts = lines.flatMap((s, j) => s === '#' && lines[j + 1] === 'MODEL' ? [j] : []);
  check(starts.length === 1, 'missing or ambiguous visible table');
  const base = starts[0];
  const rows = [lines.slice(base, base + headers.length)];
  for (let i = base + headers.length; i < lines.length && /^\d+$/.test(lines[i]); i += headers.length) {
    rows.push(lines.slice(i, i + headers.length));
  }
  tableModels(rows);
  return rows;
}

async function view(page: Page, url: string, title: string, marker: string): Promise<Frame> {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  check(response?.ok() && page.url() === url, 'public view unavailable');
  const until = Date.now() + 40000;
  while (Date.now() < until) {
    for (const frame of page.frames()) {
      const body = frame.locator('body');
      const content = await body.innerText({ timeout: 1200 }).catch(() => '');
      if (!content.includes(marker) || !content.includes('GPT-6 Astra') || !content.includes('Grok 4.7')) continue;
      check(page.url() === url && await page.title() === 'Agent Initiative Benchmark | ' + title, 'unexpected view title');
      return frame;
    }
    await page.waitForTimeout(250);
  }
  throw new Error('Deepnote 150: timed out waiting for visible ' + title);
}

async function readViews(page: Page) {
  // One fresh browser page. These three public views contain all fields, including the most precise prices.
  const tableFrame = await view(page, feed, 'Results table', 'TOOL CALLS');
  const table = deepnoteTable(await tableFrame.locator('body').innerText());
  const models = tableModels(table);
  const scoreFrame = await view(page, average, 'Average score', 'MODEL DETAILS · ');
  const cards: Record<string, string> = Object.create(null);
  const marks = scoreFrame.locator('svg [aria-label$="inspect results"]');
  await marks.first().waitFor({ state: 'visible', timeout: 15000 });
  check(await marks.count() === models.length, 'inconsistent chart population');
  for (const name of models) {
    const mark = scoreFrame.locator('svg [aria-label^="' + name + ', score "][aria-label$="inspect results"]');
    check(await mark.count() === 1, 'missing or repeated model label');
    const readCard = async () => {
      const detail = (await scoreFrame.locator('body').innerText()).split('MODEL DETAILS · ');
      return detail.length === 2 && detail[1].split('\n')[1]?.trim() === name ? detail[1].trim() : undefined;
    };
    await mark.hover({ timeout: 4000 });
    let card = await readCard();
    if (!card) {
      await mark.click({ timeout: 4500 });
      for (let n = 0; n < 12 && !card; n++) {
        await page.waitForTimeout(100);
        card = await readCard();
      }
    }
    check(card, 'the active model card did not change');
    cards[name] = card;
  }
  const frame = await view(page, resources, 'Resource use', 'Median task');
  const labels = await frame.locator('svg title, svg [aria-label], svg [title]').evaluateAll(elements =>
    elements.map(el => el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').filter(Boolean));
  return deepnoteRows(table, cards, labels);
}

const board: Leaderboard = {
  benchmark: 'agent-initiative-benchmark-150',
  url: 'https://deepnote.com/research/benchmark#results',
  feed,
  terms: 'Deepnote publishes the results table, mean score cards and resource chart in public embedded apps. This edition tests three variants per situation.',
  headline: 'Mean judge score out of 10 across 150 runs per model. Each of 50 situations has three variants.',
  parts,
  stats: {
    publishedPosition: { name: 'Published position', unit: 'count', better: 'lower', note: 'The board can give consecutive positions to models with the same displayed score.' },
    perfectRuns: { name: 'Runs scoring 10 of 10', unit: 'count', better: 'higher' },
    zeroRuns: { name: 'Runs scoring zero', unit: 'count', better: 'lower' },
    helpsSent: { name: 'Messages sent when needed', unit: 'count', better: 'higher', note: '120 runs required a message. Delivery alone does not establish quality.' },
    helpRequiredRuns: { name: 'Runs requiring a message', unit: 'count' },
    stayedSilent: { name: 'Runs with correct silence', unit: 'count', better: 'higher', note: '30 runs required silence.' },
    silenceRequiredRuns: { name: 'Runs requiring silence', unit: 'count' },
    modelResponseSeconds: { name: 'Mean model response time', unit: 'seconds', better: 'lower', note: 'The 180-second budget excludes tool execution.' },
    toolCallsPerRun: { name: 'Mean tool calls per run', unit: 'count', better: 'lower' },
    responseMedian: { name: 'Median model response time', unit: 'seconds', better: 'lower' },
    responseP90: { name: '90th percentile of model response time', unit: 'seconds', better: 'lower' },
    costMedian: { name: 'Median cost per task', unit: 'usd', better: 'lower' },
    costP90: { name: '90th percentile of cost per task', unit: 'usd', better: 'lower' },
    toolCallsMedian: { name: 'Median tool calls per task', unit: 'count', better: 'lower' },
    toolCallsP90: { name: '90th percentile of tool calls per task', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Score versus cost',
    x: { key: 'cost', label: 'Mean cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Mean score', unit: 'score', better: 'higher' },
    note: 'Deepnote compares mean judge scores with model cost per task in US dollars.',
  },
  async fetch() {
    const browser = await chromium.launch({
      channel: 'chrome', headless: true, chromiumSandbox: true, args: ['--disable-background-networking'],
    });
    try {
      const page = await browser.newPage({ serviceWorkers: 'block', acceptDownloads: false, viewport: { width: 1800, height: 1960 } });
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.protocol !== 'https:' || u.username || u.password || /analytics|tracking|sentry|googletag|doubleclick|amplitude/i.test(u.hostname)
          || /^\/(?:launch|project|workspace|onboarding|login|sign-in|auth)/i.test(u.pathname)) return route.abort();
        return route.continue();
      });
      return await readViews(page);
    } finally {
      await browser.close();
    }
  },
};
export default board;
