import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

// The project homepage now defaults to VBVR-Pro. The original board still
// serves its own results, including Image Preview, on the Bench page.
const feed = 'https://video-reason.com/bench/';
const categories = ['Abstraction', 'Knowledge', 'Perception', 'Spatiality', 'Transformation'];
const parts: Record<string, { name: string, group: string }> = {
  id_avg: { name: 'In domain', group: 'Split' },
  ood_avg: { name: 'Out of domain', group: 'Split' },
};
for (const [prefix, group] of [['all', 'All'], ['id', 'In domain'], ['ood', 'Out of domain']])
  for (const name of categories) parts[prefix + '_' + name.toLowerCase()] = { name, group };
const keys = ['overall', ...Object.keys(parts)];

export function parseVBVR(html: string): LeaderboardRow[] {
  const blocks = Array.from(html.matchAll(/<script\s+id="leaderboard-data"\s+type="application\/json">([\s\S]*?)<\/script>/g));
  if (blocks.length !== 1 || !html.includes('Model performance rankings on VBVR-Bench.'))
    throw Error('Missing original VBVR-Bench data');
  const data = JSON.parse(blocks[0][1]);
  if (JSON.stringify(data.categories) !== JSON.stringify(categories) || !Array.isArray(data.models))
    throw Error('Unrecognized VBVR-Bench taxonomy');
  const out: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const entry of data.models) {
    const { name, scores, type, output_modality: modality } = entry;
    if (typeof name !== 'string' || !name.trim() || !['image', 'video'].includes(modality))
      throw Error('Invalid VBVR-Bench model');
    const key = JSON.stringify([name, modality]);
    if (seen.has(key)) throw Error('Duplicate VBVR-Bench run');
    seen.add(key);
    if (type === 'reference' && name === 'Human') continue;
    if (!['baseline', 'open-source', 'proprietary'].includes(type) || name === 'Human')
      throw Error('Unknown VBVR-Bench entry type');
    if (Object.keys(scores).length !== keys.length ||
        keys.some(k => !Number.isFinite(scores[k]) || scores[k] < 0 || scores[k] > 1))
      throw Error('Invalid VBVR-Bench scores');
    const { overall, ...metrics } = scores;
    const mode = modality === 'image' ? 'Image Preview' : 'Video';
    out.push({
      model: name, setting: type === 'baseline' ? mode + ', VBVR baseline' : mode,
      score: overall, metrics, open: type === 'baseline' ? undefined : type === 'open-source',
    });
  }
  if (out.length < 19 || !out.some(r => r.model === 'VBVR-Wan2.2') || !out.some(r => r.model === 'VBVR-BAGEL'))
    throw Error('Incomplete VBVR-Bench leaderboard');
  return out;
}
const board: Leaderboard = {
  benchmark: 'vbvr-bench',
  url: feed + '#leaderboard', feed,
  terms: 'Video-Reason publishes the original VBVR-Bench results on its Bench page.',
  headline: 'The board reports an overall score from 0 to 1. It lists Video and Image Preview results together and breaks down each result by domain and category.',
  // The original board links to Wan-AI/Wan2.2-I2V-A14B-Diffusers.
  aliases: { 'Wan 2.2 I2V': 'wan2-2-i2v-a14b' },
  parts,
  exactMetrics: Object.keys(parts),
  async fetch() { return parseVBVR(await fetchText(feed, {}, 1)); },
};
export default board;
