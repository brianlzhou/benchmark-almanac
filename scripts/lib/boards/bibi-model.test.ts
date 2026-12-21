import assert from 'node:assert/strict';
import test from 'node:test';
import { bodyHooks, slug } from '../util.ts';
import { bibiModel, readBiBi } from './bibi-model.ts';

// BiBi Model AI Benchmark Lab, https://www.bibimodel.com/leaderboard/.
// CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Blind scores condensed on 2026-12-15.
// Each cell holds BiBi Score, blind quality, reliability and USD per usable result.
const jobs = [
  ['Image', 'Commercial & bilingual posters (1K)', '/image/posters/', 'per poster', '2026-11-01'],
  ['Image', 'Social covers & thumbnails (1K)', '/image/social-covers/', 'per cover', '2026-12-05'],
  ['Image', 'Professional headshots (1K)', '/image/headshots/', 'per headshot', '2026-12-05'],
  ['Image', 'Ecommerce product photos (1K)', '/image/product-photos/', 'per photo', '2026-11-01'],
  ['Image', 'Character reference sheets (2K)', '/image/character-sheets/', 'per sheet', '2026-12-05'],
  ['Video', 'Realistic human video (5 s)', '/video/realistic-human-video/', 'per clip', '2026-12-05'],
  ['Video', 'Vertical product video ads (10 s)', '/video/product-ads/', 'per ad', '2026-12-05'],
];
const published: [string, (number[] | null)[]][] = [
  ['GPT Image 2.5', [[87,76,100,0.025], [81,66,100,0.025], [81,66,100,0.025], [80,64,100,0.025], [79,67,90,0.05], null, null]],
  ['Seedream 5.0 Pro', [[77,74,100,0.063], [69,63,95,0.066], [68,59,100,0.063], [72,66,100,0.063], [61,53,80,0.13], null, null]],
  ['MiniMax H3', [null, null, null, null, null, [76,57,100,0.5], [76,66,83,1]]],
  ['Gemini Omni 1.1 Flash', [null, null, null, null, null, [71,58,94,0.75], [75,65,100,1.5]]],
  ['Nano Banana 2.1', [[74,72,100,0.075], [71,67,100,0.075], [66,59,95,0.075], [67,66,81,0.075], [66,57,85,0.1], null, null]],
  ['Wan 3.0', [null, null, null, null, null, [72,57,81,0.5], [73,58,83,0.88]]],
  ['Grok Video 1.5', [null, null, null, null, null, [73,66,100,1.13], [62,55,83,2.25]]],
  ['Grok Image 2.0', [[68,67,100,0.1], [65,61,100,0.1], [61,54,100,0.1], [66,63,100,0.1], [72,66,100,0.13], null, null]],
  ['Kling 4.0', [null, null, null, null, null, [69,54,88,0.64], [51,62,33,3.38]]],
  ['FLUX 3 Image', [[65,67,90,0.11], [60,52,100,0.1], [63,57,100,0.1], [63,60,94,0.1], [67,60,100,0.15], null, null]],
  ['Seedance 2.5', [null, null, null, null, null, [65,59,100,1.75], [51,48,67,3.5]]],
  ['Ideogram 4.5', [[60,58,90,0.11], [47,47,70,0.14], [60,55,90,0.1], [59,62,75,0.12], [43,38,45,0.14], null, null]],
  ['Recraft V4.1', [[59,47,90,0.07], [53,40,85,0.074], null, null, [38,38,65,0.4], null, null]],
  ['FLUX 3 Video', [null, null, null, null, null, [59,51,88,1.5], [55,47,83,3]]],
];
function fixture() {
  const blindGradedScores = published.flatMap(([model, cells]) => cells.flatMap((cell, i) => {
    if (!cell) return [];
    const [category, job, jobUrl, unit, lastChecked] = jobs[i];
    const [bibiScore, blindQuality, reliability, costPerUsableUsd] = cell;
    const costPerUsableUsdLabel = '$' + costPerUsableUsd.toFixed(Number(costPerUsableUsd.toFixed(2)) === costPerUsableUsd ? 2 : 3);
    return [{ model, slug: slug(model), category, job, jobUrl, unit, lastChecked, bibiScore, blindQuality, reliability, costPerUsableUsd, costPerUsableUsdLabel }];
  }));
  return {
    publisher: 'BiBi Model AI Benchmark Lab (https://www.bibimodel.com)', schemaVersion: '1.1.0',
    updated: '2026-12-15', license: 'https://creativecommons.org/licenses/by/4.0/',
    rubric: 'BiBi Score v1.0 (50% blind human visual quality, 20% objective brief reliability, 20% measured cost per usable result including retries, rescaled to 100)',
    citation: 'BiBi Model AI Benchmark Lab (2026-12-15). Blind-Graded & Objective AI Model Benchmark Dataset. https://www.bibimodel.com/leaderboard/',
    blindGradedScores, objectiveLabChecks: [{ evaluationType: 'objective_beat_check', reliability: 100 }],
  };
}

function page(d: ReturnType<typeof fixture>) {
  const leaders = (kind: string, n: number, models: [string, number][]) => {
    const list = models.map(([model, value], i) => '<li>' + (i + 1) + ' <a>' + model + '</a> avg of ' + n + ' blind-graded jobs ' + value + ' BiBi</li>');
    return '<div class="lp__head">' + kind + ' · overall mean of ' + n + ' jobs</div><ol>' + list.join('') + '</ol>';
  };
  const tr = (cells: (string | number)[]) => '<tr><td>' + cells.join('</td><td>') + '</td></tr>';
  const header = tr(['Model', 'Category', 'Job', 'BiBi Score', 'Blind quality', 'Reliability', 'Cost / usable result', 'Last checked']);
  const rows = d.blindGradedScores.map((r, i) => tr([
    i + 1 + ' ' + r.model, r.category, r.job, r.bibiScore, r.blindQuality, r.reliability + '%',
    r.costPerUsableUsdLabel + ' ' + r.unit, r.lastChecked,
  ]));
  return rows.length + ' blind scores + 1 file checks · Updated ' + d.updated +
    '<a href="/data/v1/leaderboard.json">Open dataset (CC BY 4.0)</a>' +
    leaders('Image', 5, [['GPT Image 2.5', 82], ['Seedream 5.0 Pro', 69], ['Nano Banana 2.1', 69]]) +
    leaders('Video', 2, [['MiniMax H3', 76], ['Wan 3.0', 73], ['Gemini Omni 1.1 Flash', 73]]) +
    '<table>' + header + rows.join('') + '</table>';
}

test('BiBi keeps unequal job counts, rounded ties, printed ranks and per-output costs separate', () => {
  const d = fixture(), html = page(d);
  assert.equal(d.blindGradedScores.length, 47);
  d.blindGradedScores.reverse();
  const { Image, Video } = readBiBi(JSON.stringify(d), html);
  const summary = [...Image, ...Video].map(r => [r.model, r.score, r.metrics?.publishedRank]).sort();
  assert.deepEqual(summary, [
    ['GPT Image 2.5', 82, 1], ['Seedream 5.0 Pro', 69, 2], ['Nano Banana 2.1', 69, 3],
    ['Grok Image 2.0', 66, undefined], ['FLUX 3 Image', 64, undefined], ['Ideogram 4.5', 54, undefined],
    ['MiniMax H3', 76, 1], ['Wan 3.0', 73, 2], ['Gemini Omni 1.1 Flash', 73, 3],
    ['Grok Video 1.5', 68, undefined], ['Kling 4.0', 60, undefined], ['Seedance 2.5', 58, undefined], ['FLUX 3 Video', 57, undefined],
  ].sort());
  assert.equal(Image.length, 6);
  assert.equal(Video.length, 7);
  assert.equal(Image.find(r => r.model === 'Seedream 5.0 Pro')?.metrics?.job2Cost, 0.066);
  assert.equal(Video.find(r => r.model === 'Kling 4.0')?.metrics?.job2Reliability, 33);
  assert.ok([...Image, ...Video].every(r => !('date' in r || 'trials' in r || 'cost' in r)));
});

test('BiBi rejects duplicate jobs, lost models, partial runs, source changes and invalid observations', () => {
  const mutations: ((d: ReturnType<typeof fixture>) => void)[] = [
    d => d.blindGradedScores.push(d.blindGradedScores[0]),
    d => d.blindGradedScores.pop(),
    d => d.blindGradedScores = d.blindGradedScores.filter(r => r.model !== 'Ideogram 4.5'),
    d => d.blindGradedScores = d.blindGradedScores.filter(r => r.model !== 'Recraft V4.1'),
    d => d.citation = '', d => d.license = '', d => d.updated = '2026-11-31', d => d.rubric += ' (new)', d => d.schemaVersion = '2',
    d => Object.assign(d, { overallScores: [] }), d => Object.assign(d.objectiveLabChecks[0], { bibiScore: 100 }),
    ...[
      { slug: 'renamed' }, { category: 'Audio' }, { job: 'New job' }, { jobUrl: '/unknown/' }, { unit: 'per run' },
      { bibiScore: 101 }, { blindQuality: null }, { reliability: -1 }, { costPerUsableUsd: '0.025' },
      { costPerUsableUsdLabel: '$0.25' }, { lastChecked: '2026-12-30' }, { additional: 1 },
    ].map(change => (d: ReturnType<typeof fixture>) => Object.assign(d.blindGradedScores[0], change)),
  ];
  for (const mutate of mutations) {
    const d = fixture();
    mutate(d);
    assert.throws(() => readBiBi(JSON.stringify(d), page(d)), /BiBi Model/);
  }
});

test('BiBi checks every job and both published rankings against the visible page', () => {
  const d = fixture(), html = page(d);
  for (const [before, after] of [
    ['82 BiBi', '81 BiBi'], ['73 BiBi', '72 BiBi'], ['mean of 2 jobs', 'mean of 3 jobs'],
    ['47 blind scores', '46 blind scores'], ['CC BY 4.0', 'all rights reserved'], ['>53<', '>54<'],
    ['$0.025', '$0.25'], ['>90%<', '>91%<'], ['Kling 4.0', 'unknown'],
  ]) {
    const changed = html.replace(before, after);
    assert.notEqual(changed, html);
    assert.throws(() => readBiBi(JSON.stringify(d), changed), /BiBi Model/);
  }
});

// Restore the publisher's exact row and field order from the CC BY fixture.
function release() {
  const rows = fixture().blindGradedScores;
  const order = [
    0, 1, 2, 3, 4, 5, 10, 11, 13, 14, 20, 21, 8, 27, 19, 15, 12, 6, 28, 7, 23, 17, 34, 16,
    26, 18, 24, 30, 35, 33, 32, 22, 25, 9, 31, 39, 37, 42, 40, 45, 46, 43, 29, 36, 38, 41, 44,
  ];
  const csv = ['model,category,job,bibi_score,blind_quality,reliability_pct,cost_per_usable_usd,unit,last_checked,source_url'];
  const lines = order.map(i => {
    const { model, slug, category, job, jobUrl, unit, lastChecked,
      bibiScore, blindQuality, reliability, costPerUsableUsd, costPerUsableUsdLabel } = rows[i];
    const canonicalUrl = 'https://www.bibimodel.com' + jobUrl;
    csv.push([JSON.stringify(model), category, JSON.stringify(job), bibiScore, blindQuality, reliability,
      costPerUsableUsd, JSON.stringify('USD ' + unit), lastChecked, canonicalUrl].join(','));
    return JSON.stringify({ model, slug, category, job, jobUrl, bibiScore, blindQuality, reliability,
      costPerUsableUsd, costPerUsableUsdLabel, unit, lastChecked, canonicalUrl });
  });
  return { json: lines.join('\n') + '\n', csv: csv.join('\n') + '\n' };
}

test('BiBi shares the two public reads and replays the field inventory for the second board', async t => {
  const { json, csv } = release();
  const image = bibiModel('Image'), video = bibiModel('Video');
  assert.equal(image.static, 'paper');
  assert.equal(video.static, 'paper');
  assert.match(image.feed, /\/raw\/34b854af4b87b9fb3ef66f5cbc51db5cab9d62b3\/data\/blind_scores\.jsonl$/);
  const csvUrl = image.feed.replace('.jsonl', '.csv');
  const observed: string[] = [];
  const hook = (u: string) => observed.push(u);
  bodyHooks.push(hook);
  t.after(() => { bodyHooks.splice(bodyHooks.indexOf(hook), 1); });
  const fetch = t.mock.method(globalThis, 'fetch', async (u: string, options: RequestInit) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.ok(u === image.feed || u === csvUrl);
    return new Response(u === image.feed ? json : csv);
  });
  const d = fixture();
  const live = readBiBi(JSON.stringify(d), page(d));
  assert.deepEqual(await image.fetch(), live.Image);
  assert.deepEqual(await video.fetch(), live.Video);
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(observed, [image.feed, csvUrl, video.feed, csvUrl]);
});

test('BiBi shares access failures across categories and can retry the pair on the next sync', async t => {
  const { json, csv } = release();
  const image = bibiModel('Image'), video = bibiModel('Video');
  let denied = true;
  const fetch = t.mock.method(globalThis, 'fetch', async (u: string) => {
    if (denied) return new Response('', { status: 403 });
    return new Response(u === image.feed ? json : csv);
  });
  await assert.rejects(video.fetch(), /403/);
  await assert.rejects(image.fetch(), /403/);
  assert.equal(fetch.mock.callCount(), 1);
  denied = false;
  assert.equal((await video.fetch()).length, 7);
  assert.equal((await image.fetch()).length, 6);
  assert.equal(fetch.mock.callCount(), 3);
});

test('BiBi rejects changed releases and the v2 schema for both boards', async t => {
  const image = bibiModel('Image'), video = bibiModel('Video');
  const { json, csv } = release();
  let bodies = [json, csv];
  t.mock.method(globalThis, 'fetch', async (u: string) => new Response(bodies[Number(u !== image.feed)]));
  for (const changed of [[json, csv.replace('0.025', '0.026')], [json.replace('GPT Image 2.5', 'new'), csv],
    [JSON.stringify({ schemaVersion: '2.0.0' }), csv]]) {
    bodies = changed;
    await assert.rejects(image.fetch(), /v1 release changed/);
    await assert.rejects(video.fetch(), /v1 release changed/);
  }
});
