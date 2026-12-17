import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arenaCategoryRows, splitName } from './leaderboards/lmarena-elo.ts';
import imageEdit from './leaderboards/lmarena-image-edit.ts';
import imageVideo from './leaderboards/lmarena-image-to-video.ts';
import textImage from './leaderboards/lmarena-text-to-image.ts';
import textVideo from './leaderboards/lmarena-text-to-video.ts';
import { makeResolver } from './lib/models.ts';

const boards = { image_edit: imageEdit, image_to_video: imageVideo, text_to_image: textImage, text_to_video: textVideo };
type Pair = [organization: string, model: string, id: string, a: string | null, b: string];
const image: Pair[] = [
  ['bytedance', 'Seedream 4.0', 'seedream-4-0', '2K', 'fal'],
  ['xai', 'Grok Imagine Image 2.0', 'grok-imagine-image-2-0', null, '20260801'],
];
const video: Pair[] = [
  ['google', 'Veo 3.1', 'veo-3-1-audio', 'Audio', 'Audio, 1080p'],
  ['google', 'Veo 3.1 Fast', 'veo-3-1-fast-audio', 'Audio', 'Audio, 1080p'],
];
const pairs: Record<keyof typeof boards, Pair[]> = {
  image_edit: [...image, ['xai', 'Grok Imagine Image', 'grok-imagine-image', null, 'Quality, 20260519']],
  text_to_image: [...image, ['alibaba', 'Qwen-Image', 'qwen-image', null, 'Prompt Extend'],
    ['nvidia', 'Cosmos3-Super-Text2Image', 'cosmos3-super-text2image', null, 'Agentic']],
  image_to_video: [...video, ['xai', 'Grok Imagine Video', 'grok-imagine-video', '480p', '720p']],
  text_to_video: video,
};
const published = '2026-12-16';
const row = (organization: string, model_name: string, rating = 1100, category = 'overall') => ({
  organization, model_name, rating, category, leaderboard_publish_date: published,
  rating_lower: rating - 5, rating_upper: rating + 5, vote_count: rating * 10, license: 'Proprietary',
});

test('all 12 Arena media pairs retain their catalog IDs, qualifiers, ratings and dates under reordering', () => {
  for (const subset of Object.keys(boards) as (keyof typeof boards)[]) {
    const resolve = makeResolver(boards[subset].aliases);
    for (const [org, base, id, a, b] of pairs[subset]) {
      const names = [a, b].map(s => s ? base + ' (' + s + ')' : base);
      const data = names.map((name, i) => row(org, name, 1100 + i));
      for (const order of [data, data.toReversed()]) {
        const before = arenaCategoryRows(order);
        const result = arenaCategoryRows(order, [], {}, false, subset);
        assert.equal(result.length, 2);
        for (const [i, current] of result.entries()) {
          const expected = order[i].model_name === names[0] ? a : b;
          assert.equal(current.setting ?? null, expected);
          assert.equal(resolve(current.model, current.date)?.id, id);
          assert.equal(current.date, expected === '20260801' ? '2026-08-01' :
            expected === 'Quality, 20260519' ? '2026-05-19' : published);
          const { setting, ...rest } = current;
          assert.deepEqual(rest, before[i]);
        }
      }
    }
  }
});

test('category joins use the original label even when the overall ratings tie', () => {
  const item = (name: string, score: number, category = 'overall') => row('bytedance', 'Seedream 4.0 (' + name + ')', score, category);
  const rows = arenaCategoryRows([item('2K', 1200), item('fal', 1200), item('High Res, fal', 1200),
    item('fal', 1090, 'art'), item('2K', 1110, 'art')], [], {}, true, 'text_to_image');
  assert.deepEqual(rows.map(r => [r.setting, r.metrics?.['cat:art'], r.metrics?.['votes:art']]), [
    ['2K', 1110, 11100], ['fal', 1090, 10900], [undefined, undefined, undefined],
  ]);
  assert.equal(makeResolver(textImage.aliases)(rows[2].model)?.setting, 'high res, fal');
});

test('other subsets, unverified variants and unrelated snapshots keep the existing parser behavior', () => {
  for (const [config, org, label] of [
    ['text_to_video', 'xai', 'Grok Imagine Video (720p)'],
    ['image_to_video', 'xai', 'Grok Imagine Video 1.5 (720p)'],
    ['image_to_video', 'xai', 'Grok Imagine Video (1080p)'],
    ['text_to_video', 'google', 'Veo 3 (Audio)'],
    ['text_to_video', 'google', 'Veo 3.1 (Audio, 720p)'],
    ['text_to_image', 'alibaba', 'Qwen-Image (2512)'],
    ['text_to_image', 'alibaba', 'Qwen-Image (Prompt Extend, Pro)'],
    ['text_to_image', 'another', 'Qwen-Image (Prompt Extend)'],
    ['image_edit', 'xai', 'Grok Imagine Image 2.0 (20260802)'],
    ['image_edit', 'xai', 'Grok Imagine Image (Quality)'],
    ['video_edit', 'xai', 'Grok Imagine Video (480p)'],
    ['text_style_control', 'bytedance', 'Seedream 4.0 (fal)'],
    ['webdev', 'openai', 'GPT-5.3-Codex (Codex Harness)'],
    ['text_style_control', 'meta', 'Llama 3.1 405B Instruct (FP8)'],
  ]) {
    const data = [row(org, label)];
    assert.deepEqual(arenaCategoryRows(data, [], {}, false, config), arenaCategoryRows(data));
  }
  assert.deepEqual(splitName('Grok Imagine Image (Quality, 20260519)', published),
    { model: 'Grok Imagine Image (Quality)', date: '2026-05-19' });
});
