import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v267/main/assets/zhou25g/zhou25g.pdf';

// Table 3 identifies the Qwen2-VL sizes only. The global aliases assume Instruct.
// Keep the authors' easy and hard scores in the task tables. Averaging those
// rounded cells does not recover the category scores printed in Table 7.
export function readTable3(text: string): LeaderboardRow[] {
  const section = sliceBetween(text, /Table 3:\s*Evaluation of Open-source models and TraffiX-Qwen/, /Table 4:|Table 5:|4\.2\b|4\.3\b/, 5000);
  const compact = section.replace(/\s+/g, ' ');
  if (!compact.includes('Positioning Counting Motion Class Existence') ||
      !compact.includes('Models Category Overall E H E H E H E H E H') ||
      !compact.includes('Baseline-0.5B (Ours)') || !compact.includes('Baseline-7B (Ours)')) {
    throw new Error('Unexpected TUMTraf VideoQA Table 3 header or baseline');
  }
  const expected: [string, string, string?][] = [
    ['LLAVA-OneVision 0.5B', 'LLaVA-OneVision-0.5B'],
    ['7B', 'LLaVA-OneVision-7B'],
    ['Qwen2-VL 2B', 'Qwen2-VL-2B (variant unspecified)'],
    ['7B', 'Qwen2-VL-7B (variant unspecified)'],
    ['VideoLLaMA2 2.0-7B-8F', 'VideoLLaMA2-7B', '8 frames'],
    ['2.0-7B-16F', 'VideoLLaMA2-7B', '16 frames'],
  ];
  for (const size of ['0.5B', '7B']) {
    for (const tag of ['Spatial Pooling', 'MultiRes Spatial-Pooling', 'MultiRes Token-Pruning', 'MultiRes Temporal-Pooling']) {
      expected.push([tag, 'TraffiX-Qwen-' + size, tag]);
    }
  }
  const rows: LeaderboardRow[] = [];
  const groups: string[] = [];
  for (const line of section.split(/\r?\n/)) {
    const label = line.match(/^\s*Baseline-(0\.5B|7B) \(Ours\)\s*$/);
    if (label) {
      if (label[1] !== (rows.length === 8 ? '0.5B' : rows.length === 12 ? '7B' : '')) {
        throw new Error('Unexpected TUMTraf VideoQA baseline size');
      }
      groups.push(label[1]);
      continue;
    }
    const cells = line.match(/((?:\d+\.\d{2}\s+){10}\d+\.\d{2})\s*$/);
    if (!cells) continue;
    const prefix = line.slice(0, cells.index).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    const values = cells[1].trim().split(/\s+/).map(Number);
    const entry = expected[rows.length];
    if (!entry || prefix !== entry[0] || values.some((v) => v > 100)) {
      throw new Error('Unexpected TUMTraf VideoQA Table 3 row ' + (rows.length + 1));
    }
    const [, model, setting] = entry;
    rows.push({ model, ...(setting ? { setting } : {}), score: values[10] });
  }
  if (rows.length !== expected.length || groups.join(',') !== '0.5B,7B') throw new Error('Incomplete TUMTraf VideoQA Table 3');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'tumtraf-videoqa',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v267/zhou25g.html',
  feed: FEED,
  terms: 'Published aggregate results in Zhou et al., ICML 2025, PMLR 267, Table 3. The project lists separate CC BY-NC-SA 4.0 terms for the dataset.',
  headline: 'Overall multiple-choice accuracy (%) across the five traffic question categories in Table 3.',
  async fetch() {
    return readTable3(await pdfText(FEED));
  },
};

export default board;
