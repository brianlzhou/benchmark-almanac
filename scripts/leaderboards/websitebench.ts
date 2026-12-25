// Test-pooled overall score over the complete 70-site cohort. All tokens, not output-only,
// are stored in metrics. The page embeds richer metadata than its downloadable CSV.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
const URL = 'https://website-bench.com/';
interface Model {
  id: string; name: string; org: string; group: string; source_id: string;
  overall: number; request: number; browser: number; system: number;
  overall_source?: string; archived_overall?: number;
  cost: number; tokens: number; turns: number;
  score_counts: Record<string, { passed: number; total: number }>;
}
type Site = {
  id: string; name: string;
  results: Record<string, { status: string; passed: number | null; total: number | null; value: string | null }>;
};
const cohort = 'websitebench-70-20261017';
const groups = ['request', 'browser', 'system'] as const;
const reviewed = {
  'opus55': 'claude-opus-5-5',
  'sol61': 'gpt-6.1-sol',
  'opus5': 'claude-opus-5',
  'glm': 'glm-5.3-flash',
  'deepseek': 'deepseek-v4.1-flash',
  'grok': 'grok-4.6',
  'kimi': 'kimi-k3',
  'qwen': 'qwen3.8-max',
};
// A renamed site must not displace an earlier result under a different test.
const siteIds = new Set(`1password-web 33 ace-hardware airtable amazon amazon-home-services amc-theatres angi apple article asana
aspca-pet-insurance autoslash autotrader backcountry bean-box beeradvocate blinkist blueapron
bluemercury boardgamegeek bookshop breakoutgames-2 brooklinen capterra change columbia crumbl-cookies
crunchyroll curology dooney-bourke eatthismuch etsy eventbrite everydollar everyplate fandango
freshdirect hipcamp hmart imdb insureon insurify ioby kanetix-ca leetcode legalnature linkedin llbean
lowes medium meetup notion ollie ontario-parks opentable petco petfinder petsmart ratemyprofessors resy
simplify-jobs target taskrabbit tripadvisor tripit ubereats warbyparker wayfair zennioptical`.split(/\s+/));
// Only these cells lacked scores in the archive. Never silently drop a scored site.
const gaps = new Set(['amazon/deepseek', 'apple/kimi', 'apple/qwen', 'aspca-pet-insurance/deepseek',
  'fandango/deepseek', 'petfinder/sol61', 'target/opus5', 'taskrabbit/kimi', 'wayfair/sol61']);
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Review WebsiteBench archive, paper value or coverage');
}
function validCounts(passed: number, total: number) {
  return Number.isSafeInteger(passed) && Number.isSafeInteger(total) && passed >= 0 && total > 0 && passed <= total;
}
const board: Leaderboard = {
  benchmark: 'websitebench',
  parts: {
    request: { name: 'Request', group: 'Task type' },
    browser: { name: 'Browser', group: 'Task type' },
    system: { name: 'System', group: 'Task type' },
  },
  url: URL, feed: URL + ' (leaderboard-data JSON)',
  terms: 'The WebsiteBench repository is Apache-2.0. The maker publishes score downloads and embedded JSON, and robots.txt permits the page. Source: WebsiteBench authors.',
  headline: 'Pass rate across checks in the 70-site archive. WebsiteBench displays 26.1% for Claude Opus 5.5 from Table 2. Its archive used earlier tests for Article, Crunchyroll and EveryPlate.',
  stats: {
    paperOverall: { name: 'Paper pass rate', unit: '%', better: 'higher', note: 'WebsiteBench displays this Table 2 value in place of the archived rate.' },
    totalTokens: { name: 'Mean tokens per site', unit: 'tokens' }, turns: { name: 'Mean turns per site', unit: 'count' },
    overall_passed: { name: 'Overall checks passed', unit: 'count' }, overall_total: { name: 'Overall checks', unit: 'count' },
    request_passed: { name: 'Request checks passed', unit: 'count' }, request_total: { name: 'Request checks', unit: 'count' },
    browser_passed: { name: 'Browser checks passed', unit: 'count' }, browser_total: { name: 'Browser checks', unit: 'count' },
    system_passed: { name: 'System checks passed', unit: 'count' }, system_total: { name: 'System checks', unit: 'count' },
  },
  chart: {
    title: 'Overall pass rate vs. mean cost per task',
    note: 'Archived test pass rate against mean cost per task.',
    x: { key: 'cost', label: 'Mean cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Overall pass rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const section = (id: string) => {
      const matches = [...html.matchAll(new RegExp('id="' + id + '">([\\s\\S]*?)</script>', 'g'))];
      check(matches.length === 1);
      return JSON.parse(matches[0][1]);
    };
    const d = section('leaderboard-data') as { schema_version: number; aggregation: string; cohort_id: string; total_tasks: number; resources: string; models: Model[] };
    const sites = section('waffle-data') as { version: number; cohort_id: string; models: Model[]; tasks: Site[] };
    check(d.schema_version === 3 && d.cohort_id === cohort && d.total_tasks === 70 && d.resources.includes('per-task means'));
    check(d.aggregation.includes('score_counts and archived_overall refer to the per-site archive'));
    check(sites.version === 2 && sites.cohort_id === cohort && sites.tasks.length === 70);
    check(new Set(sites.tasks.map(site => site.name)).size === 70);
    const ids = new Set(d.models.map(r => r.id));
    check(ids.size === d.models.length && sites.models.length === ids.size);
    check(new Set(d.models.map(r => r.name)).size === ids.size && new Set(d.models.map(r => r.source_id)).size === ids.size);
    for (const [id, source] of Object.entries(reviewed)) check(d.models.some(r => r.id === id && r.source_id === source));
    const keys = new Set<string>([...groups, ...Object.keys(board.stats!)]);
    const parts: NonNullable<Leaderboard['parts']> = {};
    const siteKey = (site: Site) => site.id.replace(/-(.)/g, (_, c: string) => c.toUpperCase());
    for (const site of sites.tasks) {
      const key = siteKey(site);
      check(siteIds.has(site.id) && site.name && !keys.has(key) && Object.keys(site.results).length === ids.size);
      keys.add(key);
      parts[key] = { name: site.name, group: 'Website' };
    }
    const rows: LeaderboardRow[] = d.models.map(r => {
      check(r.name && r.source_id && r.org && sites.models.some(m => m.id === r.id && m.source_id === r.source_id && m.name === r.name && m.org === r.org));
      check(['open', 'proprietary'].includes(r.group) && [r.cost, r.tokens, r.turns].every(x => Number.isFinite(x) && x > 0));
      const archive = r.score_counts.overall;
      const metrics: Record<string, number> = { request: r.request, browser: r.browser, system: r.system };
      let passed = 0, total = 0;
      for (const site of sites.tasks) {
        const cell = site.results[r.id];
        check(cell);
        if (cell.status !== 'scored') {
          check(gaps.has(site.id + '/' + r.id) && ['timeout', 'error'].includes(cell.status) && cell.passed === null && cell.total === null && cell.value === null);
          continue;
        }
        check(cell.passed !== null && cell.total !== null && validCounts(cell.passed, cell.total));
        check(cell.value === cell.passed + '/' + cell.total);
        metrics[siteKey(site)] = 100 * cell.passed / cell.total;
        passed += cell.passed;
        total += cell.total;
      }
      check(passed === archive.passed && total === archive.total && Object.keys(r.score_counts).length === 4);
      metrics.totalTokens = r.tokens * 1e6;
      metrics.turns = r.turns;
      for (const key of ['overall', ...groups] as const) {
        const c = r.score_counts[key];
        check(validCounts(c.passed, c.total));
        metrics[key + '_passed'] = c.passed;
        metrics[key + '_total'] = c.total;
        if (key !== 'overall') {
          check(Number.isFinite(r[key]) && Math.abs(r[key] - 100 * c.passed / c.total) < 1e-8);
          passed -= c.passed;
          total -= c.total;
        }
      }
      check(!passed && !total);
      // Table 2 used revised tests. The per-site archive still supplies the comparable pooled score.
      const paper = r.id === 'opus55';
      if (paper) {
        check(r.source_id === 'claude-opus-5-5' && r.overall_source === 'WebsiteBench, Table 2' && r.archived_overall !== undefined &&
          r.overall === 26.1 && archive.passed === 11812 && archive.total === 45091 &&
          html.includes('data-value="26.1" data-tip="WebsiteBench, Table 2. Archive: 11,812/45,091 on earlier test versions."'));
        metrics.paperOverall = r.overall;
      } else check(r.overall_source === undefined && r.archived_overall === undefined);
      const score = r.archived_overall ?? r.overall;
      check(Number.isFinite(score) && Math.abs(score - 100 * archive.passed / archive.total) < 1e-8);
      return { model: r.name, score, cost: r.cost, open: r.group === 'open', agentOrg: r.org, setting: cohort, metrics };
    });
    Object.assign(board.parts!, parts);
    return rows;
  },
};
export default board;
