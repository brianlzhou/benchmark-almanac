import type { Leaderboard } from './types.ts';
import { requireField as check } from '../lib/boards/published-values.ts';
import { tables, text } from '../lib/html.ts';
import { makeResolver } from '../lib/models.ts';
import { notModel } from '../lib/not-models.ts';
import { dataPath, fetchText, readJson, today } from '../lib/util.ts';

const benchmark = 'ternfield-workplace-jobs';
const url = 'https://www.ternfieldrobotics.com/leaderboard';
const setting = 'Code mode, public layouts';
const headers = ['Rank', 'Model', 'Rating', 'Passed', 'Rank range', 'Jobs passed 4 times in 5',
  'Declined', 'Cost per attempt', 'Time per attempt', 'Released'];
const months = 'January February March April May June July August September October November December'.split(' ');

function day(s: string) {
  const m = /^(\d{1,2}) ([A-Za-z]+) (\d{4})$/.exec(s);
  check(m && months.includes(m[2]), 'Ternfield date');
  const d = new Date(Date.UTC(+m[3], months.indexOf(m[2]), +m[1]));
  check(d.getUTCDate() === +m[1] && d.getUTCFullYear() === +m[3], 'Ternfield calendar day');
  return d.toISOString().slice(0, 10);
}

function count(s: string) {
  check(/^\d+$/.test(s) && Number.isSafeInteger(+s), 'Ternfield count');
  return +s;
}

function pair(s: string, separator: string) {
  const parts = s.split(separator);
  check(parts.length === 2, 'Ternfield pair');
  return parts.map(count);
}

// The same page also ranks combinations of model and driving mode on a separate four-job scale.
export function ternfieldResults(html: string, asOf: string, priorHeadline?: string) {
  const page = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  // The two publisher links identify this edition. Neither file is a feed.
  const links = [...page.matchAll(/<a\b[^>]*\shref=["']([^"']*job-panel-[^"']*)["']/gi)].map(m => m[1]);
  const panel = '/research/job-panel-2026-12/';
  check(links.length === 2 && links.includes(panel + 'attempts.csv') &&
    links.includes(panel + 'ternfield-workplace-jobs-2026-12.pdf'), 'Ternfield panel version');

  const totals = [...page.matchAll(/<p\b[^>]*class="[^"]*\btotals\b[^"]*"[^>]*>([\s\S]*?)<\/p>/gi)];
  const summary = totals.length === 1 && /^(\d+) models, 15 jobs at five simulated workplaces, (\d+) counted attempts\. Updated (.+)\.$/.exec(text(totals[0][1]));
  check(summary && count(summary[1]) >= 8 && count(summary[2]) >= 378, 'Ternfield coverage');
  const updated = day(summary[3]);
  const previous = priorHeadline?.match(/^Ternfield updated the 2026-12 panel on (\d{4}-\d\d-\d\d)\./)?.[1];
  check((priorHeadline === undefined || previous) && updated >= (previous ?? '2026-12-23') && updated <= asOf, 'Ternfield update date');

  const sections = [...page.matchAll(/<section\b[^>]*aria-labelledby="code-heading"[^>]*>([\s\S]*?)<\/section>/gi)];
  check(sections.length === 1, 'Ternfield code section');
  const section = sections[0][1];
  const heading = section.match(/<h2\b[^>]*id="code-heading"[^>]*>([\s\S]*?)<\/h2>/i);
  const boards = tables(section);
  check(heading && text(heading[1]) === 'Code mode, 15 jobs' && boards.length === 1, 'Ternfield code panel');
  const [columns, ...body] = boards[0];
  check(columns?.length === headers.length && columns.every((c, i) => c.text === headers[i]) &&
    body.length === +summary[1], 'Ternfield headers or model count');
  const models = new Set<string>();
  const slugs = new Set<string>();
  const rows = body.map((cells, i) => {
    check(cells.length === headers.length && cells[1].attrs.scope === 'row', 'Ternfield columns');
    const [place, model, rating, passes, range, jobs, declines, dollars, minutes, release] = cells.map(c => c.text);
    const slug = cells[1].html.match(/href="\/models\/([\w-]+)"/)?.[1];
    check(/[\p{L}\p{N}]/u.test(model) && !/^(?:N\/A|TBD|unknown)$/i.test(model) && !notModel(model) &&
      !models.has(model.toLowerCase()) && slug && !slugs.has(slug), 'Ternfield model');
    models.add(model.toLowerCase());
    slugs.add(slug);
    const rank = count(place), score = count(rating), declined = count(declines);
    const [passed, trials] = pair(passes, ' of ');
    const [rankP05, rankP95] = pair(range, ' to ');
    const [jobsPassingFour, jobsRun] = pair(jobs, ' of ');
    const reportedRelease = day(release);
    check(rank === i + 1 && rankP05 >= 1 && rankP05 <= rankP95 && rankP95 <= body.length, 'Ternfield rank');
    check(reportedRelease <= updated && jobsRun >= 5 && jobsRun <= 15 && trials >= jobsRun + 3 * jobsPassingFour &&
      passed + declined <= trials && jobsPassingFour <= jobsRun && 4 * jobsPassingFour <= passed, 'Ternfield attempts or release');
    const metrics: Record<string, number> = { rank, passed, rankP05, rankP95, jobsPassingFour, jobsRun, declined };
    for (const [key, value, pattern] of [
      ['costPerAttempt', dollars, /^\$(\d{1,8}(?:\.\d{1,6})?)$/],
      ['minutesPerAttempt', minutes, /^(\d{1,8}(?:\.\d{1,6})?) min$/],
    ] as const) {
      if (/^[-–—]$/.test(value)) continue;
      const number = pattern.exec(value);
      check(number, 'Ternfield ' + key);
      metrics[key] = +number[1];
    }
    return { model, score, setting, reportedRelease, trials, metrics };
  });
  check(rows.every((r, i) => !i || r.score <= rows[i - 1].score) &&
    rows.reduce((n, r) => n + r.trials, 0) === +summary[2], 'Ternfield rating order or total attempts');
  return { rows, headline: 'Ternfield updated the 2026-12 panel on ' + updated +
    '. It fits code-mode ratings against job difficulty. Models need five jobs to rank. Rank ranges can overlap.' };
}

type Entry = ReturnType<typeof ternfieldResults>['rows'][number];
type Stored = [string, string, string, null, number, string | null, null, null,
  Record<string, number>, { reportedRelease: string; trials: number }];
type Shard = { rows: Stored[]; others?: Stored[] };

// New entries can move every fitted rating. A disappearing model, observation or field needs review.
export function retainTernfield(rows: Entry[], prior: Shard, resolve: ReturnType<typeof makeResolver>) {
  const current = new Map<string, Entry>();
  for (const row of rows) {
    const hit = resolve(row.model, row.reportedRelease);
    const id = hit?.id ?? '~' + row.model;
    check(!hit?.setting && !current.has(id), 'Ternfield model identity');
    current.set(id, row);
  }
  for (const [list, prefix] of [[prior.rows, ''], [prior.others ?? [], '~']] as const) {
    for (const [key, id, mode, harness, , , , , metrics, info] of list) {
      if (key !== benchmark) continue;
      const r = current.get(prefix + id);
      check(r && r.setting === mode && harness === null && r.reportedRelease === info.reportedRelease &&
        r.trials >= info.trials && r.trials - r.metrics.passed >= info.trials - metrics.passed &&
        ['passed', 'jobsRun', 'jobsPassingFour', 'declined'].every(k => r.metrics[k] >= metrics[k]) &&
        Object.entries(metrics).every(([k, v]) => Number.isFinite(r.metrics[k]) &&
          (r.trials > info.trials || ['rank', 'rankP05', 'rankP95'].includes(k) || r.metrics[k] === v)), 'Ternfield lost measurements for ' + id);
    }
  }
}

const board: Leaderboard = {
  benchmark, url, feed: url,
  terms: 'Ternfield Robotics publishes these summary figures. Robots.txt allows this path. Site terms reserve ownership of the tasks.',
  headlineFromFeed: true,
  exactMetrics: ['rank', 'passed', 'rankP05', 'rankP95', 'jobsPassingFour', 'jobsRun', 'declined', 'costPerAttempt', 'minutesPerAttempt'],
  stats: {
    rank: { name: 'Rank', unit: 'count', better: 'lower' },
    passed: { name: 'Passed attempts', unit: 'count' },
    rankP05: { name: 'Rank, 5th percentile', unit: 'count', note: 'Ternfield resamples jobs and attempts in 300 refits.' },
    rankP95: { name: 'Rank, 95th percentile', unit: 'count', note: 'Ternfield resamples jobs and attempts in 300 refits.' },
    jobsPassingFour: { name: 'Jobs passed 4 times in 5', unit: 'count' },
    jobsRun: { name: 'Jobs run', unit: 'count' },
    declined: { name: 'Declined attempts', unit: 'count', note: 'Ternfield counts explicit declines as failures.' },
    costPerAttempt: { name: 'Gateway cost per counted attempt', unit: 'usd' },
    minutesPerAttempt: { name: 'Simulated time per counted attempt', unit: 'minutes' },
  },
  async fetch() {
    const html = await fetchText(url, { redirect: 'error' }, 1, 15_000);
    const prior = readJson<Shard>(dataPath('scores', 'rows', 't.json'));
    const aliases = readJson<{ boards: Record<string, Record<string, string>> }>(dataPath('board-aliases.json'));
    const index = readJson<{ boards: Record<string, { headline: string; rows: number; unmatched: string[] }> }>(
      dataPath('scores', 'leaderboards.json'));
    const saved = index.boards[benchmark];
    check((!saved || saved.headline) && (saved?.rows ?? 0) === prior.rows.filter(r => r[0] === benchmark).length &&
      (saved?.unmatched.length ?? 0) === (prior.others ?? []).filter(r => r[0] === benchmark).length, 'Ternfield stored coverage');
    const { rows, headline } = ternfieldResults(html, today(), saved?.headline);
    retainTernfield(rows, prior, makeResolver(aliases.boards[benchmark]));
    board.headline = headline;
    return rows;
  },
};

export default board;
