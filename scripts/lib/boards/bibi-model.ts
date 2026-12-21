import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { bodyHooks, fetchText, parseCsv, slug, today } from '../util.ts';
import { tables, text } from '../html.ts';

const url = 'https://www.bibimodel.com/leaderboard/';
// The publisher reused the /data/v1/ URL for an unrelated eight-dimension
// formula. Its December 16 release preserves the December 15 job results.
const dataset = 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/';
const revision = '34b854af4b87b9fb3ef66f5cbc51db5cab9d62b3';
const feed = dataset + 'raw/' + revision + '/data/blind_scores.jsonl';
const csvUrl = dataset + 'raw/' + revision + '/data/blind_scores.csv';
const report = dataset + 'blob/' + revision + '/data/blind_scores.csv';
const license = 'https://creativecommons.org/licenses/by/4.0/';
const publisher = 'BiBi Model AI Benchmark Lab';
const title = 'Blind-Graded & Objective AI Model Benchmark Dataset';
const rubric = 'BiBi Score v1.0 (50% blind human visual quality, 20% objective brief reliability, 20% measured cost per usable result including retries, rescaled to 100)';

// The order fixes the existing job1…job5 metric keys. The source sorts all jobs together by score.
const jobs = {
  Image: [
    ['Commercial & bilingual posters (1K)', '/image/posters/', 'per poster'],
    ['Social covers & thumbnails (1K)', '/image/social-covers/', 'per cover'],
    ['Professional headshots (1K)', '/image/headshots/', 'per headshot'],
    ['Ecommerce product photos (1K)', '/image/product-photos/', 'per photo'],
    ['Character reference sheets (2K)', '/image/character-sheets/', 'per sheet'],
  ],
  Video: [
    ['Realistic human video (5 s)', '/video/realistic-human-video/', 'per clip'],
    ['Vertical product video ads (10 s)', '/video/product-ads/', 'per ad'],
  ],
};
type Category = keyof typeof jobs;
type Grade = {
  model: string; slug: string; category: Category; job: string; jobUrl: string; unit: string;
  bibiScore: number; blindQuality: number; reliability: number;
  costPerUsableUsd: number; costPerUsableUsdLabel: string; lastChecked: string;
};
type Dataset = {
  schemaVersion: string; updated: string; publisher: string; license: string; rubric: string; citation: string;
  blindGradedScores: Grade[]; objectiveLabChecks: { evaluationType: string }[];
};

// Neither ranking reaches the sync's 20-entry loss guard. Hold withdrawals for review.
const original = {
  Image: ['GPT Image 2.5', 'Seedream 5.0 Pro', 'Nano Banana 2.1', 'Grok Image 2.0', 'FLUX 3 Image', 'Ideogram 4.5', 'Recraft V4.1'],
  Video: ['MiniMax H3', 'Gemini Omni 1.1 Flash', 'Wan 3.0', 'Grok Video 1.5', 'Kling 4.0', 'Seedance 2.5', 'FLUX 3 Video'],
};

function check(ok: unknown, issue: string): asserts ok {
  if (!ok) throw new Error('BiBi Model: ' + issue);
}
const day = (s: string) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const fields = (row: object) => Object.keys(row).sort().join(' ');
const score = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100;

function verifyPage(page: string, data: Dataset) {
  const visible = text(page);
  const grades = data.blindGradedScores;
  check(visible.includes(grades.length + ' blind scores + ' + data.objectiveLabChecks.length + ' file checks · Updated ' + data.updated) &&
    visible.includes('Open dataset (CC BY 4.0)') && page.includes('href="/data/v1/leaderboard.json"'), 'page date, counts or license changed');

  // Match the visible table independently of JSON order. An hour-long cache on the JSON
  // endpoint can briefly serve the old job scores after the public page has changed.
  const header = 'Model|Category|Job|BiBi Score|Blind quality|Reliability|Cost / usable result|Last checked';
  const found = tables(page).filter(t => t[0]?.map(c => c.text).join('|') === header);
  check(found.length === 1 && found[0].length === grades.length + 1, 'incomplete blind score table');
  const expected = new Set(grades.map(r => JSON.stringify([
    r.model, r.category, r.job, String(r.bibiScore), String(r.blindQuality), r.reliability + '%',
    r.costPerUsableUsdLabel + ' ' + r.unit, r.lastChecked,
  ])));
  for (const row of found[0].slice(1)) {
    const values = row.map(c => c.text);
    values[0] = values[0]?.replace(/^\d+ /, '');
    check(expected.delete(JSON.stringify(values)), 'duplicate job or disagreement between page and JSON');
  }
}

// The December 15 page printed these six ranks. The tie between Wan and
// Gemini cannot be resolved from the unrounded job means. Preserve its order.
// Leaderboard HTML sha256 5bc56a03a9c056fd06cf521ce4c55a931095db4b48efe043cce8cdf90d0f12cf.
const printed = {
  Image: [['GPT Image 2.5', 82], ['Seedream 5.0 Pro', 69], ['Nano Banana 2.1', 69]],
  Video: [['MiniMax H3', 76], ['Wan 3.0', 73], ['Gemini Omni 1.1 Flash', 73]],
} as const;

function ranking(kind: Category, groups: Map<string, Map<number, Grade>>, page?: string): LeaderboardRow[] {
  const n = jobs[kind].length;
  const rows: LeaderboardRow[] = [];
  check(original[kind].every(model => groups.has(model)), kind + ' model missing');
  for (const [model, grades] of groups) {
    if (grades.size !== n) {
      // The three published Recraft jobs have separate, dated tables in measure-tables.json.
      // Review any other incomplete run before deciding how to present its job results.
      check(kind === 'Image' && model === 'Recraft V4.1' && grades.size === 3 && [1, 2, 5].every(i => grades.has(i)),
        'incomplete ' + kind + ' run');
      continue;
    }
    const metrics: Record<string, number> = {};
    let sum = 0;
    for (const [i, r] of grades) {
      const key = 'job' + i;
      metrics[key] = r.bibiScore;
      metrics[key + 'Quality'] = r.blindQuality;
      metrics[key + 'Reliability'] = r.reliability;
      metrics[key + 'Cost'] = r.costPerUsableUsd;
      sum += r.bibiScore;
    }
    rows.push({ model, score: Math.round(sum / n), setting: 'Blind grading · all ' + n + ' jobs', link: url, metrics });
  }

  if (page === undefined) {
    const best = rows.map(r => r.score).sort((a, b) => b - a);
    for (const [index, [model, mean]] of printed[kind].entries()) {
      const row = rows.find(r => r.model === model);
      check(row?.metrics && !row.metrics.publishedRank && row.score === mean && best[index] === mean,
        kind + ' release disagrees with published ranking');
      row.metrics.publishedRank = index + 1;
    }
    return rows;
  }

  // The board prints only three means. It can order whole-point ties differently
  // from the unrounded means (Wan 3.0 and Gemini Omni 1.1 Flash).
  const blocks = [...page.matchAll(/<div class="lp__head">([\s\S]*?)<\/div>\s*<ol\b[^>]*>([\s\S]*?)<\/ol>/g)]
    .filter(m => text(m[1]) === kind + ' · overall mean of ' + n + ' jobs');
  check(blocks.length === 1, kind + ' overall rule changed');
  const leaders = [...blocks[0][2].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)];
  check(leaders.length === 3, kind + ' printed ranking changed');
  const best = rows.map(r => r.score).sort((a, b) => b - a);
  for (const [index, leader] of leaders.entries()) {
    const model = text(leader[1].match(/<a\b[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? '');
    const row = rows.find(r => r.model === model);
    const rank = index + 1;
    check(row?.metrics && !row.metrics.publishedRank && row.score === best[index] &&
      text(leader[1]) === rank + ' ' + model + ' avg of ' + n + ' blind-graded jobs ' + row.score + ' BiBi',
      kind + ' printed mean or rank disagrees with job scores');
    row.metrics.publishedRank = rank;
  }
  return rows;
}

export function readBiBi(json: string, html: string) {
  const data = JSON.parse(json) as Dataset;
  check(data?.schemaVersion === '1.1.0' && data.publisher === publisher + ' (https://www.bibimodel.com)' &&
    data.license === license && data.rubric === rubric, 'schema, attribution or rubric changed');
  check(data.citation === publisher + ' (' + data.updated + '). ' + title + '. ' + url, 'publisher citation changed');
  // In particular, review a newly published overall column instead of silently deriving it.
  check(fields(data) === 'blindGradedScores citation license objectiveLabChecks publisher rubric schemaVersion updated', 'dataset fields changed');
  check(day(data.updated) && data.updated >= '2026-12-15' && data.updated <= today(), 'bad dataset date');
  check(Array.isArray(data.blindGradedScores) && Array.isArray(data.objectiveLabChecks) &&
    data.objectiveLabChecks.every(r => /^objective_(?:beat|data|file|lab|text)_check$/.test(r?.evaluationType) && !('bibiScore' in r)), 'score groups changed');
  const page = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  verifyPage(page, data);
  return rankJobs(data.blindGradedScores, data.updated, page);
}

function rankJobs(records: Grade[], updated: string, page?: string) {
  const names = new Map<string, string>();
  const groups = { Image: new Map<string, Map<number, Grade>>(), Video: new Map<string, Map<number, Grade>>() };
  for (const r of records) {
    check(r?.category === 'Image' || r?.category === 'Video', 'unknown blind category');
    check(fields(r) === 'bibiScore blindQuality category costPerUsableUsd costPerUsableUsdLabel job jobUrl lastChecked model reliability slug unit',
      'blind score fields changed');
    check(typeof r.model === 'string' && r.model === r.model.trim() && !/\s{2}|[\x00-\x1f<>]/.test(r.model) &&
      r.slug && r.slug === slug(r.model) && (!names.has(r.slug) || names.get(r.slug) === r.model), 'bad model identity');
    names.set(r.slug, r.model);
    const id = jobs[r.category].findIndex(([name, path, unit]) => name === r.job && path === r.jobUrl && unit === r.unit) + 1;
    check(id, 'unknown or relabeled job');
    check(day(r.lastChecked) && r.lastChecked >= '2026-11-01' && r.lastChecked <= updated, 'bad job date');
    check([r.bibiScore, r.blindQuality, r.reliability].every(score), 'invalid job score, quality or reliability');
    check(Number.isFinite(r.costPerUsableUsd) && r.costPerUsableUsd > 0 && typeof r.costPerUsableUsdLabel === 'string' &&
      /^\$\d+\.\d+$/.test(r.costPerUsableUsdLabel) && Number(r.costPerUsableUsdLabel.slice(1)) === r.costPerUsableUsd, 'bad usable cost');
    const group = groups[r.category];
    const grades = group.get(r.model) ?? new Map<number, Grade>();
    check(!grades.has(id), 'duplicate model and job');
    grades.set(id, r);
    group.set(r.model, grades);
  }
  return { Image: ranking('Image', groups.Image, page), Video: ranking('Video', groups.Video, page) };
}

async function readPair() {
  const init = { redirect: 'error', credentials: 'omit' } as const;
  const json = await fetchText(feed, init);
  const csv = await fetchText(csvUrl, init);
  const hash = (s: string) => createHash('sha256').update(s).digest('hex');
  check(hash(json) === 'c029a389fb2e82df376dc3172ea35d09a6ca7145be0e03b620eed442730a253c' &&
    hash(csv) === 'c2c5a9f95ba57da6798e83e1c911210841de36947f9e22a63241c438e664e44e', 'v1 release changed');
  const lines = json.trimEnd().split('\n');
  const cells = parseCsv(csv);
  check(lines.length === 47 && cells.length === 47, 'v1 job count');
  const records = lines.map((line, index) => {
    const { canonicalUrl, ...r } = JSON.parse(line) as Grade & { canonicalUrl: string };
    const c = cells[index];
    check(canonicalUrl === 'https://www.bibimodel.com' + r.jobUrl && c.source_url === canonicalUrl &&
      c.model === r.model && c.category === r.category && c.job === r.job && c.unit === 'USD ' + r.unit &&
      c.last_checked === r.lastChecked && c.bibi_score === String(r.bibiScore) &&
      c.blind_quality === String(r.blindQuality) && c.reliability_pct === String(r.reliability) &&
      c.cost_per_usable_usd === String(r.costPerUsableUsd), 'v1 job mismatch');
    return r;
  });
  return { json, csv, rows: rankJobs(records, '2026-12-16') };
}
let shared: { for: Category; snapshot: ReturnType<typeof readPair> } | undefined;

export function bibiModel(kind: Category): Leaderboard {
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'BiBi prints ranks only for the top three.' },
  };
  for (const [i, [name]] of jobs[kind].entries()) {
    const key = 'job' + (i + 1);
    parts[key] = { name, unit: 'score', better: 'higher' };
    stats[key + 'Quality'] = { name: name + ' · blind quality', unit: 'score', better: 'higher' };
    stats[key + 'Reliability'] = {
      name: name + ' · reliability', unit: '%', better: 'higher',
      note: 'BiBi gives full credit for a pass, half for a small slip and none for a failure.',
    };
    stats[key + 'Cost'] = {
      name: name + ' · cost per usable output', unit: 'usd', better: 'lower',
      note: 'BiBi divides the cost of all attempts, including retries, by the number of passes and small slips.',
    };
  }
  return {
    benchmark: 'bibi-model-' + kind.toLowerCase(), url: report, feed, static: 'paper',
    terms: publisher + ', ' + title + '. CC BY 4.0 (' + license + '). Source ' + url,
    headline: 'BiBi Score v1.0. The December 15, 2026 leaderboard printed the top three means. We average all ' + jobs[kind].length + ' job scores for each complete run and round to the nearest whole point. Half points round up.',
    parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
    async fetch() {
      // Read the same snapshot for both categories. The sync resets its field inventory between them.
      if (shared?.for === kind) {
        const { snapshot } = shared;
        shared = undefined;
        const { json, csv, rows } = await snapshot;
        for (const observe of bodyHooks) { observe(feed, json); observe(csvUrl, csv); }
        return rows[kind];
      }
      const snapshot = readPair();
      shared = { for: kind === 'Image' ? 'Video' : 'Image', snapshot };
      // A failed read must also reach the other category. Don't retry an access denial on its behalf.
      return (await snapshot).rows[kind];
    },
  };
}
