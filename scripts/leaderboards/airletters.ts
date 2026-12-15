import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://airletters.github.io/';
const data = feed + 'assets/data/airletters_scaling.json';
const variants = new Set(['Video-LLaVA (w/o contrast class)', 'VideoLLaMA2 (w/o contrast class)']);
const curveNames = ['ResNeXt-50 3D', 'ResNeXt-101 3D', 'ResNeXt-152 3D', 'ResNeXt-200 3D', 'ResNet-50 + LSTM', 'ResNet-101 + LSTM'];
const curve = [1, 8, 16, 24, 32, 48];
function pct(n: unknown): number {
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 100) throw new Error('Invalid AirLetters accuracy');
  return n;
}
const board: Leaderboard = {
  benchmark: 'airletters',
  feed,
  url: feed + '#leaderboard',
  terms: 'Public results from the AirLetters project. The video files are available separately through Qualcomm.',
  headline: 'Top-1 accuracy includes both contrast classes. The authors also publish intermediate training settings from the paper’s scaling figure.',
  chart: {
    title: 'Scaling training frames',
    x: { key: 'trainingFrames', label: 'Training frames', unit: 'frames' },
    y: { key: 'score', label: 'Top-1 accuracy', unit: '%', better: 'higher' },
    note: 'The authors read the intermediate points from the paper’s figure. The one-frame points repeat separate image baselines.',
  },
  stats: { trainingFrames: { name: 'Training frames', unit: 'count', note: 'Frames per training clip in the published scaling experiment.' } },
  async fetch() {
    const html = await fetchText(feed, {}, 1);
    if (!html.includes('id="leaderboard-table"') || !html.includes('data-scaling="./assets/data/airletters_scaling.json"')) {
      throw new Error('AirLetters table or figure source changed');
    }
    const matches = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === 'Method|Type|Top-1 Accuracy ↑');
    if (matches.length !== 1) throw new Error('Expected a single AirLetters leaderboard');
    const main = new Map<string, LeaderboardRow>();
    const seen = new Set<string>();
    for (const row of matches[0].slice(1)) {
      const [model, group, value] = row.map(c => c.text);
      if (row.length !== 3 || !model || seen.has(model) || !/^\d+(?:\.\d+)?$/.test(value)) throw new Error('Invalid AirLetters model row');
      seen.add(model);
      const score = pct(Number(value));
      if (group === 'Human' && model === 'Human Performance (10 videos/class)') continue;
      if (group === 'VLM' && variants.has(model)) continue;
      if (!['Video', 'Image', 'VLM'].includes(group) || /contrast|w\/o|human/i.test(model)) throw new Error('Unexpected AirLetters classification task');
      main.set(model, { model, score, setting: group });
    }
    if (main.size < 16 || ![...variants].every(x => seen.has(x))) throw new Error('Incomplete AirLetters table');
    const source = JSON.parse(await fetchText(data, {}, 1)) as {
      frames: number[]; series: {label: string; data: number[]}[]; source: string;
    };
    if (JSON.stringify(source.frames) !== JSON.stringify(curve) || source.series.length !== curveNames.length ||
        !source.source.includes('48-frame values equal') || !source.source.includes('1-frame values equal the image-model rows')) {
      throw new Error('AirLetters scaling protocol changed');
    }
    const rows = [...main.values()];
    const found = new Set<string>();
    for (const line of source.series) {
      const model = line.label;
      const full = main.get(model);
      if (!curveNames.includes(model) || found.has(model) || full?.setting !== 'Video' || line.data.length !== curve.length) {
        throw new Error('Unexpected AirLetters series');
      }
      found.add(model);
      const values = line.data.map(pct);
      if (values.at(-1) !== full.score || !rows.some(x => x.setting === 'Image' && x.score === values[0])) {
        throw new Error('AirLetters figure and leaderboard disagree');
      }
      full.metrics = { trainingFrames: 48 };
      full.setting = 'Video, 48 training frames';
      for (const [i, k] of curve.entries()) {
        // The chart reuses the image baselines at 1 and repeats the leaderboard at 48.
        if (k === 1 || k === 48) continue;
        rows.push({ model, score: values[i], setting: 'Video, ' + k + ' training frames', metrics: { trainingFrames: k } });
      }
    }
    return rows;
  },
};

export default board;
