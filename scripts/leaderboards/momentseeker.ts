import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://yhy-2000.github.io/MomentSeeker/';
const paper = 'https://arxiv.org/pdf/2502.12558v5';
const header = ['Method', '#Size', '#Frames', 'Global-level', 'Event-level', 'Object-level', 'Overall'];
const subheader = Array.from({ length: 4 }, () => ['R@1', 'mAP@5']).flat();
const keys = ['global', 'mapGlobal', 'event', 'mapEvent', 'object', 'mapObject', 'recall', 'map'];
const labels = [
  'Global recall',
  'Global mAP',
  'Event recall',
  'Event mAP',
  'Object recall',
  'Object mAP',
  'Overall recall',
  'Overall mAP',
];
type Row = [method: string, size: string, frames: number, scores: number[]];
// The January 2026 paper adds five models and six alternative frame counts.
// Tables 2–7 match the PDF and HTML data. Scores alternate R@1 and mAP@5 in header order.
// SHA-256 of the paper: 80bacb67765435571d44c43f733b83085f6c2967cfd074255348ce80265a51ec
const paperRows: Row[] = [
  ['GPT-4o(2024-11-20)', '-', 128, [12.7, 12.7, 21.3, 22.2, 20.4, 21.5, 18.2, 18.9]],
  ['Gemini-2.5-Pro', '-', 128, [20.5, 22.5, 31.7, 33.9, 35.2, 36.3, 29.6, 31.4]],
  ['Eagle2.5', '8B', 256, [9.3, 9.2, 9.3, 9.4, 7.2, 7.4, 8.7, 8.7]],
  ['VideoChat-Flash', '7B', 256, [2.9, 3.1, 9.4, 9.4, 7.2, 7.2, 7.3, 7.4]],
  ['Video-LLaMA3', '7B', 256, [11.1, 9.9, 20.9, 19.0, 12.8, 11.7, 16.4, 14.9]],
  ['Qwen2.5VL', '7B', 96, [1.8, 1.5, 7.0, 7.0, 2.4, 2.1, 4.5, 4.3]],
  ['InternVL3', '38B', 64, [11.1, 10.5, 20.9, 21.3, 11.3, 11.5, 15.9, 16.0]],
  ['InternVL3', '38B', 128, [11.1, 10.5, 20.1, 20.5, 11.3, 11.4, 15.6, 15.7]],
  ['Qwen2.5VL', '7B', 256, [2.3, 2.2, 6.8, 7.2, 2.0, 2.1, 4.4, 4.6]],
  ['Qwen2.5VL', '7B', 64, [2.6, 2.1, 6.8, 7.0, 2.2, 2.2, 4.5, 4.5]],
  ['Qwen2.5VL', '7B', 128, [2.8, 2.4, 7.6, 7.8, 2.0, 1.9, 4.9, 4.9]],
];
const thresholds: [...Row, Record<string, number[]>][] = [
  [
    'InternVL3',
    '8B',
    96,
    [3.9, 3.5, 7.8, 8.5, 4.1, 4.1, 5.9, 6.1],
    {
      '1': [6.4, 5.8, 13.8, 15.0, 7.1, 7.1, 10.3, 10.7],
      '2': [4.4, 4.0, 10.9, 12.0, 5.8, 5.7, 8.0, 8.4],
      '4': [1.3, 1.2, 5.8, 6.3, 3.2, 3.2, 4.1, 4.3],
      '5': [1.0, 0.9, 4.0, 4.2, 2.8, 2.8, 3.0, 3.1],
    },
  ],
  [
    'InternVL3',
    '38B',
    96,
    [11.1, 10.5, 20.8, 21.2, 11.3, 11.5, 15.8, 16.0],
    {
      '1': [23.9, 22.0, 31.2, 31.8, 20.2, 19.7, 26.3, 26.1],
      '2': [18.0, 16.7, 25.6, 26.2, 15.8, 15.6, 21.0, 20.9],
      '4': [7.7, 7.5, 16.1, 16.3, 8.2, 8.1, 11.9, 12.0],
      '5': [4.6, 4.4, 12.6, 12.8, 6.3, 6.1, 9.0, 9.0],
    },
  ],
  [
    'Qwen2.5VL',
    '7B',
    768,
    [4.6, 3.8, 12.0, 12.2, 4.3, 4.2, 8.1, 8.0],
    {
      '1': [9.8, 8.8, 22.5, 22.9, 9.1, 9.0, 15.7, 15.7],
      '2': [7.2, 6.2, 16.7, 17.2, 6.7, 6.6, 11.7, 11.7],
      '4': [3.6, 2.9, 8.9, 9.0, 2.8, 2.9, 5.9, 5.8],
      '5': [3.1, 2.4, 6.7, 6.6, 1.9, 1.9, 4.4, 4.3],
    },
  ],
  [
    'TimeChat',
    '7B',
    96,
    [2.6, 2.6, 6.7, 6.7, 4.4, 4.4, 5.9, 5.9],
    {
      '1': [5.3, 5.3, 16.0, 16.0, 6.6, 6.6, 13.1, 13.1],
      '2': [3.9, 3.9, 10.5, 10.5, 5.3, 5.3, 8.8, 8.8],
      '4': [1.3, 1.3, 4.9, 4.9, 3.5, 3.5, 4.3, 4.3],
      '5': [1.3, 1.3, 2.9, 2.9, 1.8, 1.8, 2.5, 2.5],
    },
  ],
  [
    'Lita',
    '13B',
    100,
    [2.6, 2.6, 7.2, 7.2, 1.8, 1.8, 5.6, 5.6],
    {
      '1': [11.8, 11.8, 18.3, 18.3, 9.3, 9.3, 15.8, 15.8],
      '2': [7.9, 7.9, 10.6, 10.6, 4.9, 4.9, 9.1, 9.1],
      '4': [1.3, 1.3, 4.0, 4.0, 1.3, 1.3, 3.2, 3.2],
      '5': [0.0, 0.0, 2.1, 2.1, 1.3, 1.3, 1.8, 1.8],
    },
  ],
  [
    'Qwen2.5VL',
    '72B',
    768,
    [13.6, 13.0, 21.9, 21.8, 12.2, 11.9, 17.2, 16.9],
    {
      '1': [22.6, 21.2, 30.7, 30.7, 19.9, 19.0, 25.7, 25.1],
      '2': [17.5, 16.4, 26.5, 26.4, 15.8, 15.2, 21.3, 20.9],
      '4': [10.0, 9.4, 15.2, 15.2, 9.1, 8.6, 12.3, 12.0],
      '5': [6.9, 6.2, 11.8, 11.8, 5.9, 5.5, 9.0, 8.7],
    },
  ],
  [
    'LLaVA-Video',
    '72B',
    96,
    [3.6, 3.5, 8.6, 9.8, 4.6, 5.6, 6.3, 7.2],
    {
      '1': [8.5, 8.4, 16.4, 18.0, 8.3, 9.8, 12.3, 13.5],
      '2': [4.9, 4.7, 12.0, 13.5, 6.1, 7.1, 8.7, 9.7],
      '4': [2.8, 2.6, 5.0, 6.1, 4.1, 4.6, 4.3, 4.9],
      '5': [1.3, 1.1, 2.6, 3.5, 3.2, 3.6, 2.5, 3.0],
    },
  ],
  [
    'E5V',
    '8.4B',
    1,
    [13.1, 19.5, 14.5, 20.7, 14.9, 19.8, 14.3, 20.1],
    {
      '1': [21.6, 28.6, 23.5, 33.0, 26.7, 33.2, 24.1, 32.0],
      '2': [19.6, 25.9, 20.4, 28.8, 20.7, 26.9, 20.3, 27.5],
      '4': [6.2, 10.5, 10.9, 15.9, 10.6, 15.1, 9.7, 14.3],
      '5': [2.8, 5.3, 7.8, 11.7, 6.9, 10.3, 6.3, 9.7],
    },
  ],
  [
    'CoVR',
    '588M',
    15,
    [9.8, 15.4, 13.7, 19.9, 14.4, 18.9, 13.0, 18.5],
    {
      '1': [14.4, 21.4, 23.0, 31.7, 21.3, 28.0, 20.4, 28.0],
      '2': [13.1, 19.5, 19.7, 27.9, 17.4, 23.5, 17.4, 24.4],
      '4': [6.2, 9.2, 10.6, 15.8, 10.5, 14.4, 9.5, 13.7],
      '5': [3.9, 6.1, 7.7, 11.6, 7.3, 10.1, 6.6, 9.8],
    },
  ],
  [
    'InternVideo2',
    '1B',
    8,
    [16.8, 24.5, 23.5, 30.9, 17.0, 22.7, 19.7, 26.6],
    {
      '1': [29.1, 38.1, 38.8, 48.7, 27.4, 35.5, 32.7, 41.7],
      '4': [10.6, 15.5, 18.3, 23.9, 14.4, 18.6, 15.1, 20.1],
      '5': [5.7, 8.5, 14.2, 18.2, 10.8, 13.0, 11.0, 14.1],
    },
  ],
  [
    'UniIR',
    '428M',
    1,
    [14.9, 19.4, 11.5, 17.9, 8.2, 13.9, 11.2, 16.9],
    {
      '1': [24.5, 29.6, 21.6, 30.9, 20.0, 27.2, 21.7, 29.3],
      '2': [21.6, 26.3, 19.2, 27.3, 14.4, 21.3, 18.2, 25.1],
      '4': [8.8, 11.0, 8.3, 13.6, 5.6, 9.9, 7.5, 11.8],
      '5': [4.6, 5.8, 6.6, 10.3, 3.2, 6.4, 5.0, 7.9],
    },
  ],
  [
    'MM-Ret',
    '148M',
    1,
    [14.2, 17.9, 13.6, 19.4, 9.7, 15.4, 12.4, 17.7],
    {
      '1': [19.3, 25.8, 23.3, 31.1, 17.5, 25.5, 20.4, 27.9],
      '2': [17.5, 23.0, 20.1, 27.3, 14.0, 21.3, 17.4, 24.3],
      '4': [6.4, 9.4, 10.6, 15.0, 7.6, 12.2, 8.6, 12.7],
      '5': [3.1, 4.8, 6.8, 10.3, 5.0, 7.8, 5.3, 8.1],
    },
  ],
  [
    'LanguageBind',
    '428M',
    8,
    [16.2, 24.6, 21.4, 29.4, 15.5, 21.0, 18.2, 25.4],
    {
      '1': [30.4, 39.3, 38.1, 48.0, 27.2, 35.0, 32.6, 41.5],
      '2': [25.0, 33.6, 32.3, 42.6, 21.1, 28.2, 26.8, 35.6],
      '4': [10.3, 15.3, 16.7, 23.4, 11.8, 16.4, 13.5, 19.1],
      '5': [4.4, 8.4, 12.3, 17.0, 7.8, 10.5, 8.9, 12.8],
    },
  ],
];
const identity = (r: Row) => JSON.stringify(r.slice(0, 3));
const byKey = new Map(
  thresholds.map(([name, size, frames, scores, values]) => [identity([name, size, frames, scores]), { scores, values }]),
);
const variants: Record<string, string> = {
  'GPT-4o(2024-11-20)': 'GPT-4o-2024-11-20',
  'Gemini-2.5-Pro': 'Gemini 2.5 Pro (snapshot unspecified)',
  'Qwen2.5VL': 'Qwen2.5-VL',
  'Video-LLaMA3': 'VideoLLaMA3',
};

function rate(x: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(x) || Number(x) > 100) throw new Error('MomentSeeker: invalid percentage ' + x);
  return Number(x);
}
function collection(html: string, kind: string): Row[] {
  const segments = html.split('<h3>' + kind + '-based Methods</h3>');
  if (segments.length !== 2) throw new Error('MomentSeeker: missing or duplicate ' + kind + ' table');
  const table = segments[1].match(/^\s*(<table\b[\s\S]*?<\/table>)/i);
  if (!table) throw new Error('MomentSeeker: no table for ' + kind);
  const raw = tables(table[1])[0].map((r) => r.map((c) => c.text));
  if (JSON.stringify(raw.slice(0, 2)) !== JSON.stringify([header, subheader]))
    throw new Error('MomentSeeker: changed columns for ' + kind);
  const out: Row[] = [];
  for (const [name, size, frames, ...cells] of raw.slice(2)) {
    if (!name || !/^(?:-|\d+(?:\.\d+)?[MB])$/.test(size) || !/^[1-9]\d*$/.test(frames) || cells.length !== 8)
      throw new Error('MomentSeeker: malformed ' + kind + ' row');
    // The site marks an earlier GPT-4o subset with a dagger. The revised paper identifies its full run.
    if (name.endsWith('†')) continue;
    out.push([name, size, Number(frames), cells.map(rate)]);
  }
  return out;
}

export function momentRows(html: string): LeaderboardRow[] {
  const page = html.replace(/<!--[\s\S]*?-->/g, '');
  const retrieval = collection(page, 'Retrieval');
  const generation = collection(page, 'Generation');
  if (retrieval.length < 6 || generation.length < 7) throw new Error('MomentSeeker: incomplete results');
  const output: LeaderboardRow[] = [];
  const seen = new Set<string>();
  function append(row: Row, perClip: boolean, supplement = false) {
    const key = identity(row);
    if (seen.has(key)) {
      if (supplement) return;
      throw new Error('MomentSeeker: repeated method, size and frame count');
    }
    seen.add(key);
    const [name, size, n, values] = row;
    const model = (variants[name] ?? name) + (size === '-' || perClip ? '' : '-' + size);
    const metrics: Record<string, number> = { frames: n };
    keys.forEach((k, i) => {
      if (k !== 'recall') metrics[k] = values[i];
    });
    // Keep paper-only diagnostics attached to the same run. A newly revised live result wins.
    const extra = byKey.get(key);
    if (extra && extra.scores.every((score, i) => values[i] === score)) {
      for (const [t, scores] of Object.entries(extra.values))
        keys.forEach((k, i) => {
          metrics['iou' + t + k] = scores[i];
        });
    }
    output.push({
      model,
      score: values[6],
      metrics,
      setting: perClip ? 'Retrieval · ' + n + ' frames per clip' : 'Generation · ' + n + ' frames',
      ...(size === '-' ? {} : { params: parseFloat(size) / (size.endsWith('M') ? 1000 : 1) }),
      ...(supplement ? { link: paper } : {}),
    });
  }
  for (const row of retrieval) append(row, true);
  for (const row of generation) append(row, false);
  for (const row of paperRows) append(row, false, true);
  return output;
}
const board: Leaderboard = {
  benchmark: 'momentseeker',
  aliases: { 'LLaVA-Video-72B': 'llava-video-72b-qwen2' },
  url,
  feed: url,
  terms:
    'The authors publish public HTML tables on GitHub Pages and additional results in Tables 2 through 7 of arXiv:2502.12558v5.',
  headline:
    'Overall recall at one uses a temporal overlap threshold of 0.3. Frame counts are per clip for retrieval and per video for generation. Tables 2 to 7 of the revised paper add models, frame counts and thresholds. The paper supplies the full GPT-4o result.',
  parts: { global: 'Global recall', event: 'Event recall', object: 'Object recall' },
  stats: {
    frames: { name: 'Frame count', unit: 'count' },
    map: { name: 'Overall mAP@5', unit: '%', better: 'higher' },
    mapGlobal: { name: 'Global mAP@5', unit: '%', better: 'higher' },
    mapEvent: { name: 'Event mAP@5', unit: '%', better: 'higher' },
    mapObject: { name: 'Object mAP@5', unit: '%', better: 'higher' },
    ...Object.fromEntries(
      [1, 2, 4, 5].flatMap((t) =>
        keys.map((k, i) => ['iou' + t + k, { name: 'IoU 0.' + t + ' · ' + labels[i], unit: '%', better: 'higher' as const }]),
      ),
    ),
  },
  async fetch() {
    return momentRows(await fetchText(url));
  },
};
export default board;
