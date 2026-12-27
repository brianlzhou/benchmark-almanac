import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pausedBoard, pausedURL } from '../../src/lib/source-pauses.ts';
import { fetchBytes, fetchJson, fetchText } from './util.ts';
import anima from '../leaderboards/anima.ts';
import travel from '../leaderboards/travel-agent-compassion.ts';
import harvest from '../leaderboards/harvestbench.ts';
import gpuPuzzles from '../leaderboards/gpu-puzzles.ts';
import { primeByIdFeed, primeResultsFeed } from './boards/prime-intellect.ts';
import biopharma from '../leaderboards/biopharma-bench.ts';
import docvqa from '../leaderboards/docvqa.ts';
import robocolosseum from '../leaderboards/robocolosseum.ts';
import discriminators from '../leaderboards/nist-genai-2024-t2t-discriminators.ts';
import generators from '../leaderboards/nist-genai-2024-t2t-generators.ts';
import higgsfield from '../leaderboards/higgsfield-arena.ts';
import realDocBench from '../leaderboards/realdocbench.ts';
import ocrArena from '../leaderboards/ocr-arena.ts';
import voxelText from '../leaderboards/voxelbench.ts';
import voxelImage from '../leaderboards/voxelbench-image.ts';
import hwBench from '../leaderboards/hw-bench.ts';
import mana from '../leaderboards/mana-rp-bench.ts';
import dude from '../leaderboards/dude.ts';
import archive from '../leaderboards/icdar-maptext-2024.ts';
import maptext from '../leaderboards/icdar-maptext-2025.ts';
import { rrcPage } from './boards/rrc.ts';
import { makeReader } from './discover/core.ts';

test('a pause follows the exact host and its subdomains, including a separate feed', () => {
  assert.ok(pausedURL('https://voicearena.com'));
  assert.ok(pausedURL('https://www.VoiceArena.com.:443/leaderboard'));
  assert.ok(pausedBoard({ url: 'https://example.org', feed: 'https://voicearena.com/results' }));
  assert.ok(pausedBoard({ url: 'https://voicearena.com', feed: 'https://example.org' }));
  assert.ok(!pausedBoard());
  for (const url of ['https://notvoicearena.com', 'https://voicearena.com.example.org', 'https://example.org/voicearena.com',
    'https://other.supabase.co/', 'https://github.com/Voice-Arena/Garble-Bench']) assert.ok(!pausedURL(url), url);
});

test('Prime Intellect excludes the app API but permits dashboard and registry reads', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(gpuPuzzles));
  assert.ok(!pausedURL(gpuPuzzles.url));
  for (const url of ['https://APP.primeintellect.ai./api', gpuPuzzles.feed, primeByIdFeed('a', 'b'), primeResultsFeed('a', 'b')])
    assert.ok(pausedURL(url), url);
  for (const url of ['https://api.primeintellect.ai/api/v1/environmentshub/', 'https://app.primeintellect.ai.example.org/api',
    'https://app.primeintellect.ai/dashboard/environments/']) assert.ok(!pausedURL(url), url);
  await assert.rejects(gpuPuzzles.fetch(), /paused/);
  await assert.rejects(reader.text(gpuPuzzles.feed), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('Raycaster pauses imports and discovery without blocking independent dataset hosts', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(biopharma));
  assert.ok(pausedURL('https://raycaster.ai/blog/plantoperations-bench-v02'));
  assert.ok(pausedURL('https://EVAL.Raycaster.ai.:443/benchmarks/biopharma-bench/'));
  for (const url of ['https://notraycaster.ai/', 'https://raycaster.ai.example.org/',
    'https://huggingface.co/datasets/raycasterai/biopharma-bench']) assert.ok(!pausedURL(url), url);
  await assert.rejects(biopharma.fetch(), /paused/);
  await assert.rejects(reader.text('https://www.raycaster.ai/benchmarks/plantoperations-bench'), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('Extend pauses website reads while independent dataset and code hosts remain available', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(realDocBench));
  assert.ok(pausedURL(realDocBench.feed));
  assert.ok(pausedURL('https://WWW.Extend.ai.:443/resources/long-array-extraction-benchmark'));
  assert.ok(pausedURL('https://extend.ai/resources/long-array-extract'));
  for (const url of ['https://notextend.ai/', 'https://www.extend.ai.example.org/', 'https://example.org/extend.ai',
    'https://huggingface.co/datasets/Extend-AI/LongArray-Extract', 'https://github.com/extend-hq/realdoc-bench'])
    assert.ok(!pausedURL(url), url);
  await assert.rejects(realDocBench.fetch(), /paused/);
  await assert.rejects(reader.text('https://www.extend.ai/resources/long-array-extraction-benchmark'), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('HW-Bench requires permission before a sync or discovery request', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(hwBench));
  assert.ok(pausedURL(hwBench.feed));
  assert.ok(pausedURL('https://www.HW-Bench.com.:443/methodology'));
  assert.ok(!pausedURL('https://hw-bench.com.example.org/'));
  assert.ok(!pausedURL('https://nothw-bench.com/'));
  assert.ok(!pausedURL('https://example.org/hw-bench.com'));
  await assert.rejects(hwBench.fetch(), /paused/);
  await assert.rejects(reader.text('https://www.hw-bench.com/'), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('VoxelBench pauses both vote pools before fetching the leaderboard', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  for (const board of [voxelText, voxelImage]) {
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(reader.text(board.url), /paused/);
  }
  assert.ok(pausedURL('https://www.VoxelBench.ai./leaderboard'));
  assert.ok(!pausedURL('https://voxelbench.ai.example.org/leaderboard'));
  assert.equal(net.mock.callCount(), 0);
});

test('OCR Arena stays paused for imports and discovery, including the stored feed label', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(ocrArena));
  assert.ok(pausedURL(ocrArena.feed));
  assert.ok(pausedURL('https://OCRarena.ai.:443/leaderboard'));
  assert.ok(pausedURL('https://www.ocrarena.ai/api/leaderboard?view=elo'));
  assert.ok(!pausedURL('https://ocrarena.ai.example.org/'));
  assert.ok(!pausedURL('https://notocrarena.ai/'));
  assert.ok(!pausedURL('https://example.org/ocrarena.ai'));
  await assert.rejects(ocrArena.fetch(), /paused/);
  await assert.rejects(reader.text(ocrArena.url), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('the shared readers stop before a request to a paused source', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  const url = 'https://voicearena.com/test';
  for (const read of [fetchText, fetchJson, fetchBytes, reader.text, reader.json, reader.bytes, reader.request]) {
    await assert.rejects(read(url), /paused/);
  }
  assert.equal(net.mock.callCount(), 0);
});

test('Mana RP Bench retains its snapshot without a new request', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  assert.ok(pausedBoard(mana));
  assert.ok(pausedURL('https://www.Mana.Land.:443/docs/rp-bench'));
  assert.ok(!pausedURL('https://mana.land.example.org/'));
  assert.ok(!pausedURL('https://notmana.land/'));
  await assert.rejects(mana.fetch(), /paused/);
  await assert.rejects(makeReader('test', new AbortController().signal).text(mana.url), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('both NIST GenAI dashboards pause without affecting the report or other NIST sites', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  for (const board of [discriminators, generators]) {
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(reader.text(board.url), /paused/);
  }
  assert.ok(pausedURL('https://MIGAnalytics.NIST.gov.:443/content/'));
  assert.ok(!pausedURL('https://miganalytics.nist.gov.example.org/'));
  assert.ok(!pausedURL('https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.700-1.pdf'));
  assert.ok(!pausedURL('https://ai-challenges.nist.gov/'));
  assert.equal(net.mock.callCount(), 0);
});

test('RRC readers pause before any transport or accompanying paper read', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  assert.ok(pausedURL('https://RRC.CVC.UAB.ES.:443/'));
  assert.ok(!pausedURL('https://rrc.cvc.uab.es.example.org/'));
  for (const board of [docvqa, dude, maptext]) {
    assert.ok(pausedBoard(board));
    await assert.rejects(board.fetch(), /RRC reads paused/);
    await assert.rejects(rrcPage(board.url), /RRC reads paused/);
  }
  assert.ok(pausedURL(archive.url));
  assert.ok(!pausedURL(archive.feed));
  assert.ok(!pausedBoard(archive));
  assert.ok(pausedBoard({ ...archive, feed: maptext.feed }));
  assert.equal(net.mock.callCount(), 0);
});

test('the two mixed RRC boards credit their historical paper tables separately', () => {
  for (const [board, day] of [[docvqa, '2021-01-05'], [dude, '2023-09-11']] as const) {
    assert.equal(board.static, undefined);
    assert.equal(board.feed, board.url);
    assert.equal(board.sources?.paper.published, day);
    assert.ok(board.sources?.paper.url.endsWith('v3'));
    assert.ok(pausedBoard(board));
  }
});

test('CompassionBench excludes API feeds and sample captures while HarvestBench uses the public page', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  for (const board of [anima, travel]) {
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(reader.text(board.feed), /paused/);
  }
  assert.ok(!pausedBoard(harvest));
  assert.ok(pausedURL('https://COMPASSIONBENCH.COM.:443/api/tac/category-scores?task=tac'));
  assert.ok(pausedURL('https://compassionbench.com/api/dimension-scores'));
  assert.ok(pausedURL('https://compassionbench.com/crueltybench/samples/1.png'));
  for (const url of [anima.url, travel.url, 'https://compassionbench.com/assets/index.js',
    'https://compassionbench.com/api-guide/', 'https://compassionbench.com.example.org/api/']) {
    assert.ok(!pausedURL(url), url);
  }
  assert.equal(net.mock.callCount(), 0);
});

test('PhAIL keeps its public pages and skips chart and replay API requests', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  assert.ok(!pausedURL('https://phail.ai/benchmark/robolab?thinking=free'));
  assert.ok(!pausedURL('https://phail.ai/model/NVIDIA%20GR00T'));
  assert.ok(!pausedURL('https://phail.ai.example.org/api/'));
  assert.ok(pausedURL('https://PHAIL.AI.:443/api/episode/1'));
  await assert.rejects(fetchText('https://phail.ai/api/benchmark/droid/charts'), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('RoboColosseum pauses both API tracks and keeps the public landing page', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  assert.ok(!pausedURL(robocolosseum.url));
  assert.ok(pausedBoard(robocolosseum));
  assert.ok(pausedURL('https://robocolosseum.ai/api/leaderboard?track=fine-tuning'));
  assert.ok(!pausedURL('https://robocolosseum.ai/api-docs/'));
  assert.ok(!pausedURL('https://robocolosseum.ai.example.org/api/'));
  await assert.rejects(robocolosseum.fetch(), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('Cekura pauses direct service reads but keeps independently hosted releases', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  assert.ok(pausedURL('https://BENCHMARKS.CEKURA.AI.:443/speech-to-speech'));
  assert.ok(pausedURL('https://www.cekura.ai/'));
  assert.ok(!pausedURL('https://cekura.ai.example.org/'));
  assert.ok(!pausedURL('https://huggingface.co/datasets/cekura/s2s-agent-bench'));
  for (const id of [
    'cekura-agent', 'cekura-real', 'cekura-production', 'cekura-stt', 'cekura-tts',
    'cekura-turn', 'cekura-voice-agent-workflows', 'ck-eq', 'ck-sts-index', 'ck-tts-index',
  ]) {
    const board = (await import('../leaderboards/' + id + '.ts')).default;
    assert.ok(pausedBoard(board), id);
    await assert.rejects(board.fetch(), /paused/);
  }
  const release = (await import('../leaderboards/cekura-red-team.ts')).default;
  assert.ok(pausedURL(release.url));
  assert.ok(!pausedURL(release.feed));
  assert.ok(!pausedBoard(release));
  assert.ok(pausedBoard({ ...release, feed: release.url }));
  assert.equal(net.mock.callCount(), 0);
});

test('LLM Jokes Arena and SOL-ExecBench keep their snapshots without requests', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  for (const id of ['llm-jokes-arena', 'sol-execbench']) {
    const board = (await import('../leaderboards/' + id + '.ts')).default;
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    await assert.rejects(board.fetch(), /paused/);
    await assert.rejects(makeReader('test', new AbortController().signal).text(board.url), /paused/);
  }
  assert.ok(pausedURL('https://LLM-Jokes-Arena.com./leaderboard'));
  assert.ok(pausedURL('https://research.NVIDIA.com./benchmarks/sol-execbench/api/leaderboard/collection/1/B200?evaluation_stack_version=v1.1'));
  for (const url of ['https://llm-jokes-arena.com.example.org/', 'https://research.nvidia.com/benchmarks/sol-execbench-other',
    'https://research.nvidia.com/benchmarks/other', 'https://github.com/NVIDIA/sol-execbench']) assert.ok(!pausedURL(url));
  assert.equal(net.mock.callCount(), 0);
});

test('Higgsfield pauses the Arena and its feed before any network access', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const reader = makeReader('test', new AbortController().signal);
  assert.ok(pausedBoard(higgsfield));
  assert.ok(pausedURL(higgsfield.url));
  assert.ok(pausedURL(higgsfield.feed));
  assert.ok(pausedURL('https://FNF-API-GW.Higgsfield.ai.:443/fnf-arena/leaderboard?category=video&task=t2v'));
  assert.ok(!pausedURL('https://higgsfield.ai.example.org/'));
  assert.ok(!pausedURL('https://nothiggsfield.ai/arena'));
  assert.ok(!pausedURL('https://example.org/higgsfield.ai'));
  await assert.rejects(higgsfield.fetch(), /paused/);
  await assert.rejects(reader.text(higgsfield.url), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('Daloopa, DualEntry and Bretton stop before network access and retain independent feeds', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const discovery = makeReader('test', new AbortController().signal);
  for (const host of ['daloopa.com', 'dualentry.com', 'bretton.com']) {
    assert.ok(pausedURL('https://' + host + '/'));
    assert.ok(!pausedURL('https://' + host + '.example.org/'));
    assert.ok(!pausedURL('https://not' + host + '/'));
    await assert.rejects(discovery.text('https://WWW2.' + host.toUpperCase() + '.:443/benchmark'), /paused/);
  }
  for (const id of ['daloopa-financial-retrieval', 'dualentry-accounting-ai-benchmark']) {
    const board = (await import('../leaderboards/' + id + '.ts')).default;
    assert.ok(pausedBoard(board));
    assert.ok(pausedURL(board.feed));
    await assert.rejects(board.fetch(), /paused/);
  }
  const release = (await import('../leaderboards/finretrieval-v2.ts')).default;
  assert.ok(!pausedBoard(release));
  assert.ok(!pausedURL('https://github.com/daloopa/finretrieval-v2'));
  assert.equal(net.mock.callCount(), 0);
});
