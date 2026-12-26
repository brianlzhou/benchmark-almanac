// Only Spring Prompt's own score is open data. /leaderboard also uses licensed
// third-party results. No part of that ranking belongs in this reader.
import { createHash } from 'node:crypto';
import { tables } from '../lib/html.ts';
import { fetchText, today } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const page = 'https://springprompt.com/score';
const data = 'https://springprompt.com/data';
const feed = data + '/score.json';
const credit = 'Spring Prompt (springprompt.com)';
const licence = 'https://creativecommons.org/licenses/by/4.0/';
const components = ['CatalogBench', 'DeckBench', 'SurveyBench', 'ROASBench', 'BulletBench'];
const keys = components.map(b => b.toLowerCase());
const fields = ['rank', 'model', 'model_name', 'developer', 'score', 'benchmarks', 'of', ...keys];

// These are the minimum numbers of decimal percentiles published on December 26.
// A missing component is normal for some models. A shrinking board needs review.
const minimum = [42, 44, 36, 43, 35];
// A gain for one model can hide a lost percentile for another. Keep every
// published cell from Spring Prompt's 2026-12-26-4110ddf6f7d6 release
// (https://springprompt.com/data, CC BY 4.0). Future models may join freely.
const reviewed: { absent: string[]; models: string[] }[] = [
  { absent: [], models: [
    'alibaba-qwen4-max', 'anthropic-claude-fable-5-2', 'anthropic-claude-haiku-4-5',
    'anthropic-claude-haiku-5-5', 'deepseek-deepseek-v4-1-flash-1017', 'google-gemini-3-1-pro-preview',
    'google-gemini-3-5-flash-lite', 'google-gemini-3-8-flash', 'google-gemini-4-argon',
    'google-gemini-4-carbon', 'google-gemini-4-hydrogen', 'google-gemini-4-neon',
    'google-gemini-helium', 'meta-muse-ember', 'meta-muse-wonder',
    'minimax-minimax-m3-1-flash', 'mistral-mistral-5-nano', 'mistral-mistral-large-4-0',
    'mistral-mistral-medium-3-5', 'moonshotai-kimi-k3-2-flash', 'openai-gpt-6-1-terra',
    'openai-gpt-6-2-astra', 'openai-gpt-6-2-sol', 'openai-gpt-6-luna',
    'stepfun-step-5', 'zai-glm-5-3-flashx-legal', 'zai-glm-5-4',
  ] },
  { absent: ['bulletbench'], models: [
    'alibaba-qwen4-35b-a3b', 'anthropic-claude-opus-5-5', 'minimax-minimax-m4',
    'mistral-mistral-5-flash', 'particle-ai-particle-1', 'thinkingmachines-inkling-2-mini',
  ] },
  { absent: ['catalogbench'], models: [
    'inception-mercury-3', 'moonshotai-kimi-k3-1-pro',
  ] },
  { absent: ['roasbench'], models: [
    'openai-gpt-6-1-sol',
  ] },
  { absent: ['surveybench'], models: [
    'anthropic-claude-sonnet-5-5', 'meta-muse-spark-1-3', 'moonshotai-kimi-k3',
    'openai-gpt-6-astra', 'openai-gpt-6-sol',
  ] },
  { absent: ['surveybench', 'bulletbench'], models: [
    'alibaba-qwen3-8-max-0902', 'anthropic-claude-fable-5-1', 'xai-grok-4-7',
  ] },
];

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Spring Prompt Score: ' + why);
}

function record(value: unknown, required: string[], optional: string[] = []): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    required.every(k => Object.hasOwn(value, k)) &&
    Object.keys(value).every(k => required.includes(k) || optional.includes(k)), 'unexpected fields');
}

function label(value: unknown): asserts value is string {
  check(typeof value === 'string' && value.length > 0 && value.length <= 180 &&
    value.trim() === value && !/[<>\x00-\x1f]/.test(value), 'invalid label');
}

function decimal(value: unknown): asserts value is number {
  check(typeof value === 'number' && value >= 0 && value <= 100 && Number.isInteger(value * 10), 'invalid decimal score');
}

// Each surface rounds independently. A published 92.5 can display as 92.
function displayed(value: number, whole: string): number {
  check(/^(?:0|[1-9]\d?|100)$/.test(whole) && Math.abs(Number(whole) - value) <= 0.5, 'page and download disagree');
  return Number(whole);
}

export function springPromptScore(input: unknown, html: string) {
  record(input, ['name', 'method', 'min_benchmarks', 'benchmarks', 'scores', 'licence', 'licence_url',
    'attribution', 'source_url', 'release', 'releases_url'], ['pinned_url', 'test_your_prompt']);
  check(input.name === 'Spring Prompt Score' && input.source_url === data && input.releases_url === data + '/releases.json' &&
    input.licence === 'Creative Commons Attribution 4.0 International (CC BY 4.0)' &&
    input.licence_url === licence && input.attribution === credit, 'unexpected source or license');
  const { release, scores } = input;
  check(typeof release === 'string' && /^\d{4}-\d\d-\d\d-[a-f0-9]{12}$/.test(release), 'invalid release');
  const day = release.slice(0, 10);
  check(day >= '2026-12-26' && day <= today() && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day) &&
    (!Object.hasOwn(input, 'pinned_url') || input.pinned_url === data + '/releases/' + release + '/score.json'), 'stale or invalid release');
  // The method fixes the commerce cohort, best setting, equal weights, missing
  // components and first-party scope. Review the definition if any of it changes.
  check(typeof input.method === 'string' &&
    createHash('sha256').update(input.method).digest('hex') === '340b0aa09c82748e80cf8f06f79475ee760e5aabaaa77abf1fd7f9bb1da4120d' &&
    input.min_benchmarks === 3 && JSON.stringify(input.benchmarks) === JSON.stringify(keys), 'method changed');
  const rows = scoreRows(scores, html);
  const byLink = new Map(rows.map(row => [row.link, row.metrics!]));
  for (const { absent, models } of reviewed) for (const slug of models) {
    const metrics = byLink.get(page + '#' + slug);
    check(metrics && keys.every(k => absent.includes(k) || Object.hasOwn(metrics, k)), 'lost reviewed result for ' + slug);
  }
  return { release, rows };
}

export function scoreRows(scores: unknown, html: string): LeaderboardRow[] {
  check(Array.isArray(scores) && scores.length >= 44, 'missing scores');
  const grid = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === '#|Model|Score|Coverage|Percentile on each benchmark');
  check(grid.length === 1 && grid[0].length === scores.length + 1, 'incomplete standings');
  const ids = [...html.matchAll(/<tr\b[^>]*\bid="([^"]+)"/gi)].map(m => m[1]);
  const slugs = new Set<string>(), names = new Set<string>();
  const counts = keys.map(() => 0);
  let last = Infinity, previousWhole = Infinity, rank = 0;
  const rows: LeaderboardRow[] = scores.map((item: unknown, i: number) => {
    record(item, fields);
    const { model: slug, model_name: name, score, developer } = item;
    label(slug);
    label(name);
    label(developer);
    decimal(score);
    check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !slugs.has(slug) && !names.has(name), 'ambiguous model');
    slugs.add(slug);
    names.add(name);
    const cells = grid[0][i + 1];
    check(cells.length === 5 && ids[i] === slug && cells[1].html.includes('href="/models/' + slug + '"') &&
      cells[1].text === name + ' ' + developer, 'model identity mismatch');
    const whole = displayed(score, cells[2].text);
    check(score <= last && whole <= previousWhole, 'out of order');
    if (whole !== previousWhole) rank = i + 1;
    check(item.rank === rank && cells[0].text.replace(/\s*=$/, '') === String(rank), 'wrong rank or tie');
    last = score;
    previousWhole = whole;

    const parts = cells[4].text.split(' ');
    check(parts.length === keys.length * 2 && item.of === keys.length, 'unexpected component count');
    const metrics: Record<string, number> = { rank, displayedScore: whole, of: item.of };
    let present = 0;
    for (const [j, k] of keys.entries()) {
      const v = item[k], shown = parts[j * 2 + 1];
      check(parts[j * 2] === components[j], 'component order changed');
      if (v === null) {
        check(shown === '–', 'unexpected missing percentile');
        continue;
      }
      decimal(v);
      displayed(v, shown);
      metrics[k] = v;
      counts[j]++;
      present++;
    }
    check((item.catalogbench !== null || item.roasbench !== null) && item.benchmarks === present && present >= 3 &&
      cells[3].text === present + ' of 5 benchmarks', 'coverage mismatch');
    metrics.benchmarks = present;
    // The publisher supplies the aggregate. Its rounded inputs cannot recover it.
    return { model: name, score, metrics, link: page + '#' + slug, preserveSourceNumbers: true };
  });
  check(counts.every((n, j) => n >= minimum[j]), 'lost component results');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'springprompt-score',
  url: page,
  feed,
  terms: credit + ' publishes its own scores at ' + data + ' under CC BY 4.0 (' + licence + '). We reformat the results.',
  retainParticipants: true,
  headlineFromFeed: true,
  parts: Object.fromEntries(components.map((name, i) => [keys[i], {
    name: name + ' percentile', group: 'Benchmark', unit: 'score', better: 'higher' as const,
  }])),
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'Models with the same whole score share a rank.' },
    displayedScore: { name: 'Score on the public page', unit: 'score', better: 'higher', note: 'The download gives one decimal place.' },
    benchmarks: { name: 'Benchmarks scored', unit: 'count' },
    of: { name: 'Benchmarks in the score', unit: 'count' },
  },
  async fetch() {
    const init = { redirect: 'error' as const, credentials: 'omit' as const };
    const json = await fetchText(feed, init, 1, 15_000);
    check(json.length <= 500_000, 'oversized download');
    const html = await fetchText(page, init, 1, 15_000);
    check(html.length <= 2_000_000, 'oversized page');
    const { release, rows } = springPromptScore(JSON.parse(json), html);
    board.terms = credit + ', release ' + release + ' from ' + data +
      ' under CC BY 4.0 (' + licence + '). We reformat scores and match model names to catalog IDs.';
    board.headline = credit + ', release ' + release + ' from ' + data +
      '. We reformat the scores under CC BY 4.0. Spring Prompt ranks ties on whole points.';
    return rows;
  },
};
export default board;
