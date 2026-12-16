import { fetchJson } from '../lib/util.ts';
import { check, dubovskyRows, type DubovskyFeed } from '../lib/boards/dubovsky.ts';
import type { Leaderboard } from './types.ts';

const feed = 'https://dubovskylabs.com/data/bungalow-benchmark.json';
export function bungalowResults(data: DubovskyFeed) {
  return dubovskyRows(data, 'bungalow', (r, row, metrics, settings) => {
    check(!/\bHigh\b/i.test(r.model), 'unranked High refinement in main ranking');
    check(r.provenance.promptVersion && r.provenance.runType, 'missing Blender protocol');
    if (r.model === 'Fable 5.1') check(['Fable', 'Anthropic'].includes(r.publisher), 'unknown Fable publisher');
    settings.unshift('Ultra by default');
    const preview = r.evaluation.en.playability;
    check(preview === 'Working 3D preview', 'changed Blender preview status');
    metrics.preview = 1;
    check(r.originalBlend && row.link, 'missing Blender file or viewer');
    const file = /^https:\/\/dubovskylabs\.com\/assets\/downloads\/bungalow\/([a-z0-9-]+)\.blend$/.exec(r.originalBlend.url);
    check(file && !file[1].endsWith('-high') && Number.isSafeInteger(r.originalBlend.bytes) && r.originalBlend.bytes > 0,
      'invalid Blender file');
    metrics.blendBytes = r.originalBlend.bytes;
    const url = new URL(row.link);
    check(url.pathname === '/benchmarks/blender-viewer/index.html' &&
      url.searchParams.getAll('model').length === 1 &&
      url.searchParams.get('model') === 'bungalow/' + file[1], 'unexpected Blender viewer');
    row.link = row.link.replace(/([?&])lang=sk\b/, '$1lang=en');
  });
}
const board: Leaderboard = {
  benchmark: 'dubovsky-bungalow',
  url: 'https://dubovskylabs.com/bungalow-benchmark/',
  feed,
  terms: 'Dubovsky Labs links this public JSON from its Bungalow results page.',
  aliases: { 'Fable 5.1': 'claude-fable-5-1' },
  headline: 'Marek Dubovsky ranks the final renders by visual quality. First place is best. The separate GPT-6 Astra High refinement has no rank.',
  stats: {
    followUpRecords: { name: 'Published follow-up records', unit: 'count', note: 'Both ranked results used multiple prompts. A zero means that the author published no individual follow-up records.' },
    preview: { name: 'Working 3D preview', unit: 'count', note: 'We encode “Working 3D preview” as 1. The preview does not determine rank.' },
    blendBytes: { name: 'Original Blender file size in bytes', unit: 'count' },
  },
  exactMetrics: ['blendBytes'],
  async fetch() { return bungalowResults(await fetchJson<DubovskyFeed>(feed)); },
};
export default board;
