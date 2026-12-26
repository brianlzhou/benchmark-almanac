import assert from 'node:assert/strict';
import test from 'node:test';
import { checkRetainedParticipants } from '../board-identities.ts';
import { bodyHooks } from '../util.ts';
import { bibiV2, readBibiV2 } from './bibi-v2.ts';

// BiBi Model AI Benchmark Lab, https://www.bibimodel.com/leaderboard/ (2026-12-26).
// CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Condensed scores in rank order.
// Each row gives the label, maker, slug, overall, value, samples, human involvement and eight scores.
// Descriptions and price labels in this test are synthetic.
type Row = [string, string, string, number, number, number, boolean, number[]];
type Scale = [string, string, number][];
const imageScale: Scale = [
  ['textAccuracy', 'Text & Posters', 0.16],
  ['photorealism', 'Photorealism', 0.15],
  ['productIntegrity', 'Product & Ecom', 0.13],
  ['characterConsistency', 'Identity & Sheets', 0.11],
  ['promptAdherence', 'Prompt Adherence', 0.14],
  ['aestheticCraft', 'Aesthetic & Art', 0.11],
  ['resolutionDetail', '2K/4K Detail', 0.1],
  ['reliability', 'First-Pass Rate', 0.1],
];
const imageRows: Row[] = [
  ['GPT Image 2.6 Pro', 'OpenAI', 'gpt-image-2-6', 93.3, 74.6, 28, false, [96, 90, 95, 90, 96, 90, 92, 96]],
  ['Nano Banana 3', 'Google', 'nano-banana-3', 93, 71, 33, false, [93, 96, 93, 91, 92, 94, 93, 91]],
  ['Seedream 5.5', 'ByteDance', 'seedream-5-5', 91.6, 73.5, 28, false, [92, 91, 92, 89, 93, 91, 94, 90]],
  ['GPT Image 2.5', 'OpenAI', 'gpt-image-2-5', 90.3, 77.6, 38, true, [94, 86, 91, 92, 92, 84, 86, 97]],
  ['Midjourney V8.2', 'Midjourney', 'midjourney-v8-2', 89, 70.5, 16, false, [86, 93, 85, 84, 86, 98, 93, 89]],
  ['Nano Banana Pro', 'Google', 'nano-banana-pro', 89, 58.6, 10, false, [89, 90, 90, 86, 89, 88, 92, 88]],
  ['GPT Image 2.6 Fast', 'OpenAI', 'gpt-image-2-6-flare', 87.5, 80.7, 10, false, [91, 84, 88, 85, 90, 84, 86, 91]],
  ['Qwen Image 3.0', 'Alibaba', 'qwen-image-3-0', 87.1, 73.4, 18, false, [91, 84, 89, 82, 89, 84, 89, 87]],
  ['Kling Image 4.0', 'Kuaishou', 'kling-image-4-0', 86.3, 75.7, 16, false, [83, 89, 86, 89, 85, 88, 88, 83]],
  ['Seedream 5.0 Pro', 'ByteDance', 'seedream-5-0-pro', 85.6, 63, 38, true, [89, 84, 87, 79, 84, 84, 85, 93]],
  ['Nano Banana 2.1', 'Google', 'nano-banana-2-1', 84.1, 61.7, 38, true, [85, 86, 85, 78, 83, 84, 81, 90]],
  ['Niji 8', 'Midjourney', 'niji-8', 83.1, 66.6, 12, false, [79, 70, 76, 88, 84, 97, 89, 91]],
  ['FLUX 3 Image', 'Black Forest Labs', 'flux-3-image', 82.5, 56.4, 38, true, [77, 84, 80, 86, 79, 81, 84, 93]],
  ['Grok Image 2.0', 'xAI', 'grok-image-2-0', 82.2, 56.9, 38, true, [80, 79, 82, 88, 80, 76, 80, 96]],
  ['Midjourney V8.1', 'Midjourney', 'midjourney-v8-1', 81, 65.3, 8, false, [71, 87, 76, 77, 78, 95, 89, 80]],
  ['Z-Image Turbo', 'Tongyi-MAI', 'z-image-turbo', 78.6, 86.1, 6, false, [74, 82, 78, 74, 79, 78, 79, 86]],
  ['Ideogram 4.5', 'Ideogram', 'ideogram-4-5', 74.1, 49.9, 38, true, [80, 70, 75, 68, 74, 76, 74, 74]],
  ['Recraft V4.1', 'Recraft', 'recraft-v4-1', 71.6, 46.5, 25, true, [74, 64, 71, 62, 72, 77, 76, 80]],
];
const videoScale: Scale = [
  ['motionPhysics', 'Motion & Physics', 0.16],
  ['temporalConsistency', 'Long-Take Continuity', 0.15],
  ['cameraControl', 'Camera Choreography', 0.13],
  ['visualFidelity', '1080p/4K Visuals', 0.14],
  ['nativeAudio', 'Native Audio & Sync', 0.11],
  ['characterActing', 'Human Acting & Hands', 0.11],
  ['commercialAd', '9:16 Product & Text', 0.1],
  ['reliability', 'First-Pass Rate', 0.1],
];
const videoRows: Row[] = [
  ['Seedance 2.6', 'ByteDance', 'seedance-2-6', 92.4, 64.3, 22, false, [94, 93, 92, 95, 89, 91, 93, 90]],
  ['Kling 4.5 Preview', 'Kuaishou', 'kling-4-5', 91, 63.7, 29, false, [92, 94, 89, 93, 90, 92, 89, 87]],
  ['HappyWan Prime', 'Alibaba', 'happywan-prime', 89.3, 63.3, 14, false, [89, 91, 92, 90, 90, 88, 86, 87]],
  ['Seedance 2.6 Flash', 'ByteDance', 'seedance-2-6-flash', 88, 77.2, 10, false, [89, 88, 88, 89, 86, 86, 88, 89]],
  ['Wan 3.0 Prime', 'Alibaba', 'wan-3-0-prime', 86.5, 67.1, 10, false, [87, 86, 89, 88, 83, 85, 86, 87]],
  ['PixVerse V7', 'PixVerse', 'pixverse-v7', 85.8, 69.4, 11, false, [86, 84, 86, 88, 87, 84, 85, 86]],
  ['Seedance 2.5', 'ByteDance', 'seedance-2-5', 84.9, 61.5, 22, true, [85, 86, 86, 85, 82, 84, 83, 88]],
  ['MiniMax H3 Max', 'MiniMax', 'minimax-h3-max', 84.5, 67.2, 8, false, [84, 84, 82, 86, 85, 87, 84, 84]],
  ['Kling 4.0', 'Kuaishou', 'kling-4-0', 84.3, 60.4, 28, true, [85, 85, 84, 88, 81, 85, 81, 84]],
  ['FLUX 3.1 Video', 'Black Forest Labs', 'flux-3-1-video', 83.1, 60.3, 6, false, [83, 84, 82, 89, 77, 81, 83, 84]],
  ['Grok Video 1.5', 'xAI', 'grok-video-1-5', 81.9, 59.9, 13, true, [80, 81, 78, 84, 86, 86, 79, 82]],
  ['MiniMax H3', 'MiniMax', 'minimax-h3', 81.5, 79.2, 20, true, [79, 80, 79, 80, 83, 79, 85, 91]],
  ['Gemini Omni 1.2 Flash', 'Google', 'gemini-omni-1-2-flash', 80.5, 87.3, 8, false, [78, 79, 79, 80, 84, 78, 83, 86]],
  ['Vidu Q4', 'Shengshu', 'vidu-q4', 79.1, 66.5, 6, false, [79, 82, 78, 80, 75, 79, 78, 81]],
  ['Happy Horse 1.1', 'Happy Horse', 'happy-horse-1-1', 77.7, 68.7, 7, false, [80, 77, 78, 79, 74, 76, 76, 80]],
  ['MAGI-2', 'Sand.ai', 'magi-2', 77, 80.5, 8, false, [81, 78, 77, 77, 70, 75, 74, 82]],
  ['Wan 3.0', 'Alibaba', 'wan-3-0', 73.6, 74.1, 22, true, [76, 76, 85, 76, 35, 74, 81, 83]],
  ['Sora 2 (Legacy)', 'OpenAI', 'sora-2', 72.4, 47.1, 6, false, [75, 74, 73, 78, 68, 72, 70, 65]],
];

function fixture() {
  const meta = (scale: Scale) => scale.map(([key, label, weight]) => ({ key, label, weight }));
  const rows = (list: Row[], scale: Scale) => list.map(([model, maker, slug, overallScore, valueScore, sampleCount, human, values], i) => ({
    model, maker, slug, overallScore, valueScore, sampleCount, rank: i + 1,
    evalMethod: human ? 'Human+AI Lab' : 'AI Lab Verified',
    dimensions: Object.fromEntries(scale.map(([key], j) => [key, values[j]])),
    tier: 'A', avgCostUsd: 0.1, costLabel: '$0.1 (est)', bestFor: 'a, b', evidenceUrl: '/models/' + slug + '/',
  }));
  return {
    publisher: 'BiBi Model AI Benchmark Lab (https://www.bibimodel.com)',
    schemaVersion: '2.0.0',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    updated: '2026-12-26',
    citation: 'BiBi Model AI Benchmark Lab (2026-12-26). BiBi Score v2.0 Multi-Dimension AI Model Benchmark Dataset. https://www.bibimodel.com/leaderboard/',
    rubric: 'BiBi Score v2.0 — Pure weighted 8-dimension capability score (0-100). Cost efficiency is isolated in valueScore (0.65 * overallScore + 0.35 * logCostEfficiency) so budget models never artificially outrank flagships.',
    imageDimensions: meta(imageScale), videoDimensions: meta(videoScale),
    overallImageRankings: rows(imageRows, imageScale), overallVideoRankings: rows(videoRows, videoScale),
  };
}
type Fixture = ReturnType<typeof fixture>;
function download(d: Fixture) {
  const lines = ['category,rank,model,maker,tier,overall_score,value_score,avg_cost_usd,cost_label,eval_method,best_for,evidence_url'];
  for (const kind of ['Image', 'Video'] as const) {
    for (const r of d[kind === 'Image' ? 'overallImageRankings' : 'overallVideoRankings']) {
      lines.push([kind, r.rank, JSON.stringify(r.model), r.maker, r.tier, r.overallScore, r.valueScore, r.avgCostUsd,
        r.costLabel, r.evalMethod, JSON.stringify(r.bestFor), 'https://www.bibimodel.com' + r.evidenceUrl].join(','));
    }
  }
  return lines.join('\r\n') + '\r\n';
}

test('BiBi v2 preserves separate scales, printed ranks at ties, and the published precision', () => {
  const d = fixture(), csv = download(d);
  d.overallImageRankings.reverse();
  const { Image, Video } = readBibiV2(JSON.stringify(d), csv);
  assert.deepEqual(Image.slice(4, 6).map(r => [r.score, r.metrics?.publishedRank]), [[89, 5], [89, 6]]);
  assert.deepEqual(Image[0].metrics, {
    textAccuracy: 96, photorealism: 90, productIntegrity: 95, characterConsistency: 90, promptAdherence: 96,
    aestheticCraft: 90, resolutionDetail: 92, reliability: 96, valueScore: 74.6, sampleCount: 28, publishedRank: 1,
  });
  assert.equal(Video[8].score, 84.3); // 84.35 before rounding
  assert.equal(Video[8].setting, 'Human+AI Lab');
  assert.equal(Video[7].metrics?.nativeAudio, 85);
  assert.equal(Video[7].setting, 'AI Lab Verified');
  assert.equal(Video[7].link, 'https://www.bibimodel.com/models/minimax-h3-max/');
  assert.equal(Image.length, 18);
  assert.equal(Video.length, 18);
  assert.ok([...Image, ...Video].every(r => Object.keys(r.metrics!).length === 11 &&
    !('date' in r || 'cost' in r || 'trials' in r || 'verified' in r)));
});

test('BiBi v2 rejects changed weights, malformed scores, lost models, and mismatched identities in either board', () => {
  const mutations: ((d: Fixture) => void)[] = [
    d => d.schemaVersion = '1.1.0', d => d.rubric += ' new', d => d.publisher = '', d => d.license = '',
    d => d.updated = '2026-11-31', d => d.citation = '', d => d.videoDimensions[0].weight = 0.15,
    d => d.imageDimensions[1].label = 'New', d => d.videoDimensions.pop(), d => d.overallImageRankings.pop(),
    d => d.overallVideoRankings[1].slug = d.overallVideoRankings[0].slug,
    d => d.overallImageRankings[4].model = 'gpt image 2.6 PRO',
    d => d.overallImageRankings[0].dimensions.textAccuracy = 90,
    d => d.overallVideoRankings[0].dimensions.other = 0,
    d => d.overallVideoRankings[0].dimensions.reliability = 100.1,
    d => d.overallImageRankings[4].rank = 6,
    ...[
      { overallScore: 91 }, { overallScore: 93.31 }, { valueScore: -1 }, { valueScore: '61' }, { rank: 2 },
      { sampleCount: 0 }, { sampleCount: 0.1 }, { evalMethod: 'Unspecified' }, { maker: 'Unknown' },
      { model: '' }, { evidenceUrl: '//elsewhere/' }, { slug: 'clone' }, { avgCostUsd: null },
    ].map(change => (d: Fixture) => Object.assign(d.overallImageRankings[0], change)),
  ];
  for (const mutate of mutations) {
    const d = fixture();
    mutate(d);
    assert.throws(() => readBibiV2(JSON.stringify(d), download(d)), /BiBi v2/);
  }
});

test('BiBi v2 needs complete agreement with the other export', () => {
  const d = fixture(), json = JSON.stringify(d), csv = download(d);
  for (const [original, replacement] of [
    ['category', 'type'], ['93.3', '93.0'], ['Video,2,', 'Video,1,'], ['74.6', '74.1'],
    ['AI Lab Verified', 'Human+AI Lab'], ['Image,1,', 'Video,22,'], ['"a, b"', '"a, b",0'],
    ['MiniMax H3 Max', 'MiniMax H3'], ['0.1,', '0.2,'], ['/gpt-image-2-6/', '/other/'],
  ]) {
    const bad = csv.replace(original, replacement);
    assert.notEqual(bad, csv);
    assert.throws(() => readBibiV2(json, bad), /BiBi v2/);
  }
  assert.throws(() => readBibiV2(json, csv.slice(0, csv.indexOf('Video,18,'))), /BiBi v2/);
  assert.throws(() => readBibiV2(json, csv + csv.split('\r\n')[1].replace('Image,1,', 'Image,22,')), /extra/);
});

test('BiBi v2 shares two public reads, preserving the field inventory and explicit variant identities', async t => {
  const d = fixture(), json = JSON.stringify(d), csv = download(d);
  const image = bibiV2('Image'), video = bibiV2('Video');
  const calls: string[] = [];
  const record = (u: string) => calls.push(u);
  bodyHooks.push(record);
  t.after(() => { bodyHooks.splice(bodyHooks.indexOf(record), 1); });
  const csvUrl = image.url + 'bibimodel-v2.csv';
  const fetch = t.mock.method(globalThis, 'fetch', async (u: string, options: RequestInit) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.ok(u === image.feed || u === csvUrl);
    return new Response(u === image.feed ? json : csv);
  });
  const rows = readBibiV2(json, csv);
  assert.deepEqual(await video.fetch(), rows.Video);
  assert.deepEqual(await image.fetch(), rows.Image);
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(calls, [image.feed, csvUrl, video.feed, csvUrl]);
  assert.ok(image.aliasesOnly && video.aliasesOnly && image.retainParticipants && video.retainParticipants);
  assert.equal(image.aliases?.['GPT Image 2.6 Fast'], 'gpt-image-2-6-flare');
  assert.equal(image.aliases?.['GPT Image 2.6 Pro'], 'gpt-image-2-6-sunburst');
  assert.equal(image.aliases?.['GPT Image 2.5'], undefined);
  assert.equal(video.aliases?.['MiniMax H3 Max'], 'minimax-h3-max');
  assert.equal(video.aliases?.['MiniMax H3'], 'minimax-h3');
  assert.equal(video.aliases?.['Sora 2 (Legacy)'], undefined);
  const previous = { rows: rows.Video.map(r => [video.benchmark, r.model, r.setting ?? null, null] as const) };
  assert.throws(() => checkRetainedParticipants(previous, { rows: [...previous.rows.slice(1), previous.rows[1]] }), /lost/);
});

test('BiBi v2 shares a refusal, then retries with fresh data', async t => {
  const d = fixture(), image = bibiV2('Image'), video = bibiV2('Video');
  let denied = true;
  const fetch = t.mock.method(globalThis, 'fetch', async (u: string) => {
    if (denied) return new Response('', { status: 403 });
    return new Response(u === image.feed ? JSON.stringify(d) : download(d));
  });
  await assert.rejects(image.fetch(), /403/);
  await assert.rejects(video.fetch(), /403/);
  assert.equal(fetch.mock.callCount(), 1);
  denied = false;
  assert.equal((await image.fetch()).length, 18);
  assert.equal((await video.fetch()).length, 18);
  assert.equal(fetch.mock.callCount(), 3);
});
