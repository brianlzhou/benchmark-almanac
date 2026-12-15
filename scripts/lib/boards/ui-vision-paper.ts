import type { LeaderboardRow } from '../../leaderboards/types.ts';

// Fixed figures from Nayak et al., https://arxiv.org/pdf/2503.15661, pages 7–9 and 23–25.
// Keep the README authoritative. A paper result must match the model and every shared cell.
// Table 3 disagrees on Spatial for MiniCPM-V-8B and InternVL2-8B. Skip both joins.
// Table 9 measures only Basic queries. The mean output tokens use the GPT-4 tokenizer.
type Supplement = {
  checked: string[];
  added: string[];
  rows: Map<string, (number | null)[]>;
};

// UI-Vision, Tables 3, 8 and 9. The live columns come first in the order shown below.
const element: Supplement = {
  checked: ['basic', 'functional', 'spatial', 'score'],
  added: ['basicEducation', 'basicBrowsers', 'basicDevelopment', 'basicProductivity', 'basicCreativity', 'basicEntertainment', 'functionalEducation', 'functionalBrowsers', 'functionalDevelopment', 'functionalProductivity', 'functionalCreativity', 'functionalEntertainment', 'spatialEducation', 'spatialBrowsers', 'spatialDevelopment', 'spatialProductivity', 'spatialCreativity', 'spatialEntertainment', 'basicCommon', 'basicRare', 'functionalCommon', 'functionalRare', 'spatialCommon', 'spatialRare', 'basicDegradation', 'functionalDegradation', 'spatialDegradation', 'basicTokens', 'basicLatency', 'basicGpus'],
  rows: new Map<string, (number | null)[]>([
    ['GPT-4o (snapshot unspecified)', [1.58, 1.52, 1.03, 1.38, 2.23, 0.0, 1.86, 1.16, 1.14, 4.88, 1.4, 0.0, 3.19, 0.83, 0.91, 3.66, 0.94, 0.0, 1.48, 1.22, 0.51, 3.57, null, null, null, null, null, null, null, null, null, null, null, null]],
    ['Gemini-1.5-pro (snapshot unspecified)', [0.79, 0.28, 0.57, 0.55, 0.47, 0.0, 1.6, 0.83, 0.46, 0.0, 0.0, 1.79, 0.27, 0.17, 0.46, 0.0, 0.94, 0.0, 0.89, 0.54, 0.34, 0.0, null, null, null, null, null, null, null, null, null, null, null, null]],
    ['Gemini-Flash-2.0', [0.45, 0.4, 0.05, 0.3, 0.0, 0.0, 0.27, 0.66, 0.68, 0.0, 0.47, 1.79, 0.0, 0.66, 0.23, 0.0, 0.0, 0.0, 0.0, 0.14, 0.0, 0.0, null, null, null, null, null, null, null, null, null, null, null, null]],
    ['Claude-3.5-Sonnet (snapshot unspecified)', [5.08, 5.19, 3.15, 4.47, 3.26, 16.1, 5.32, 6.94, 1.83, 4.88, 5.12, 19.6, 4.79, 5.95, 2.51, 4.88, 2.83, 9.68, 5.03, 2.43, 2.56, 7.14, 5.85, 0.58, 4.39, 0.0, 1.73, 2.56, 90.09, 100.0, -47.98, 8.28, null, null]],
    ['Claude-3.7-Sonnet', [9.48, 7.73, 7.6, 8.27, 6.51, 12.5, 7.98, 11.24, 9.13, 11.0, 5.12, 7.14, 8.24, 9.92, 6.16, 4.88, 6.6, 9.68, 7.69, 7.43, 7.85, 10.7, 9.26, 3.47, 8.78, 1.73, 6.92, 1.92, 62.53, 80.3, 72.25, 47.5, null, null]],
    ['Qwen-2.5VL-7B', [1.24, 0.79, 0.51, 0.85, 0.47, 0.0, 1.33, 1.65, 0.68, 1.22, 0.47, 0.0, 0.8, 1.16, 0.46, 1.22, 0.47, 0.0, 1.48, 0.0, 0.51, 0.0, null, null, null, null, null, null, null, null, null, null, null, null]],
    ['InternVL2.5-8B', [2.48, 2.82, 0.98, 2.09, 0.93, 8.93, 3.46, 2.31, 1.37, 4.88, 1.4, 7.14, 3.72, 2.81, 1.6, 6.1, 0.94, 3.23, 1.78, 0.68, 0.68, 3.57, null, null, null, null, null, null, null, null, null, null, null, null]],
    ['Qwen-2VL-7B', [3.44, 3.22, 1.45, 2.7, 2.79, 7.14, 3.72, 3.97, 0.68, 12.2, 2.79, 12.5, 3.19, 3.97, 0.68, 6.1, 0.47, 3.23, 2.37, 1.08, 0.51, 3.57, 3.41, 0.58, 2.44, 0.0, 0.69, 0.64, 82.99, 100.0, 7.25, 116.1, 1.36, 1.0]],
    ['ShowUI-2B', [8.07, 7.67, 2.07, 5.94, 5.12, 16.1, 9.84, 9.09, 3.42, 19.5, 5.12, 12.5, 9.31, 8.6, 4.11, 15.9, 0.94, 9.68, 2.96, 2.7, 0.68, 3.57, 7.8, 5.2, 8.78, 5.2, 2.08, 1.28, 33.33, 40.77, 38.46, 25.9, 4.73, 1.0]],
    ['AriaUI-25.3B', [12.2, 14.0, 3.98, 10.1, 10.7, 23.2, 13.0, 12.9, 8.22, 20.7, 12.6, 19.6, 15.4, 14.6, 10.5, 22.0, 3.77, 9.68, 4.44, 4.86, 2.22, 7.14, 13.7, 9.82, 13.2, 8.09, 4.5, 3.2, 28.32, 38.71, 28.89, 14.0, 2.38, 4.0]],
    ['UGround-v1-7B', [15.4, 17.1, 6.25, 12.9, 11.6, 35.7, 19.7, 15.0, 11.0, 18.3, 15.4, 33.9, 22.3, 16.5, 11.6, 19.5, 4.25, 6.45, 9.76, 6.35, 4.44, 14.3, 15.1, 10.4, 16.1, 13.3, 6.23, 5.13, 31.13, 17.39, 17.66, null, null, null]],
    ['OSAtlas-7B', [12.2, 11.2, 3.67, 9.02, 10.7, 23.2, 13.3, 12.6, 8.22, 22.0, 11.6, 16.1, 11.4, 12.7, 7.53, 13.4, 3.77, 6.45, 5.62, 3.65, 2.22, 7.14, 11.7, 6.93, 9.76, 8.09, 3.11, 3.85, 40.77, 17.11, -23.79, 40.6, 0.76, 1.0]],
    ['UGround-7B', [11.5, 12.2, 2.79, 8.83, 10.2, 23.2, 14.9, 10.6, 7.53, 19.5, 12.1, 25.0, 15.2, 11.2, 7.99, 20.7, 2.36, 0.0, 4.14, 2.7, 2.22, 7.14, null, null, null, null, null, null, null, null, null, 6.42, 0.6, 1.0]],
    ['Aguvis-7B', [17.8, 18.3, 5.06, 13.7, 16.7, 37.5, 22.3, 16.2, 12.6, 26.8, 17.2, 35.7, 21.5, 18.0, 13.0, 24.4, 5.19, 9.68, 6.51, 4.05, 4.78, 14.3, 15.6, 10.4, 17.1, 10.4, 3.46, 3.21, 33.33, 39.18, 7.23, 18.3, 1.38, 1.0]],
    ['UI-TARS-7B', [20.1, 24.3, 8.37, 17.6, 15.4, 41.1, 21.8, 21.2, 13.2, 39.0, 20.5, 41.1, 25.5, 26.5, 16.0, 45.1, 6.6, 12.9, 11.0, 9.19, 5.8, 17.9, 20.5, 11.6, 23.4, 15.6, 8.3, 5.13, 43.41, 33.33, 38.19, 66.1, 4.97, 2.0]],
    ['CogAgent-9B', [12.0, 12.2, 2.63, 8.94, 11.2, 14.3, 12.5, 13.7, 8.68, 15.9, 11.6, 14.3, 11.4, 14.7, 8.22, 18.3, 3.3, 0.0, 1.18, 4.05, 1.37, 7.14, 19.5, 6.36, 16.1, 4.05, 6.23, 0.64, 67.38, 74.84, 89.73, 173.2, 6.14, 1.0]],
    ['SeeClick-9.6B', [9.42, 4.68, 2.07, 5.39, 7.44, 23.2, 13.0, 8.43, 5.48, 17.1, 4.65, 7.14, 5.32, 3.97, 4.34, 7.32, 0.47, 6.45, 3.25, 1.22, 2.73, 3.57, null, null, null, null, null, null, null, null, null, null, null, null]],
    ['UGround-v1-72B', [27.9, 26.7, 14.9, 23.2, 27.0, 42.9, 31.7, 26.6, 22.8, 40.2, 25.1, 33.9, 30.6, 26.6, 21.0, 40.2, 15.1, 25.8, 19.8, 13.4, 12.8, 25.0, 26.8, 17.9, 26.8, 14.5, 15.9, 12.8, 33.21, 45.9, 19.5, null, null, null]],
    ['UI-TARS-72B', [31.4, 30.5, 14.7, 25.5, 30.7, 48.2, 32.7, 33.6, 21.9, 51.2, 29.8, 46.4, 30.9, 34.1, 22.6, 36.6, 13.7, 16.1, 19.2, 15.4, 11.1, 25.0, 34.6, 20.8, 33.7, 18.5, 16.6, 11.5, 39.88, 45.1, 30.72, 57.6, 12.1, 4.0]],
  ]),
};

// UI-Vision, Tables 4 and 10. The live columns come first in the order shown below.
const layout: Supplement = {
  checked: ['score', 'precision', 'recall'],
  added: ['paperTokens', 'paperLatency', 'paperGpus'],
  rows: new Map<string, (number | null)[]>([
    ['GPT-4o (snapshot unspecified)', [20.0, 59.6, 24.1, 33.9, null, null]],
    ['Claude-3.5-Sonnet (snapshot unspecified)', [22.4, 64.3, 26.8, 166.2, null, null]],
    ['Gemini-1.5-pro (snapshot unspecified)', [30.8, 67.8, 36.9, 20.1, null, null]],
    ['Qwen-2VL-7B', [24.3, 65.7, 33.4, 25.7, 0.95, 1.0]],
    ['MiniCPM-V-8B', [16.3, 25.7, 43.6, 18.8, 0.66, 1.0]],
    ['OSAtlas-7B', [28.2, 66.4, 41.6, 39.8, 0.95, 1.0]],
  ]),
};

// UI-Vision, Tables 5 and 11. The live columns come first in the order shown below.
const action: Supplement = {
  checked: ['clickMoveDistance', 'clickMoveRecall', 'dragDistance', 'dragRecall', 'typingCorrect', 'hotkeyCorrect', 'score'],
  added: ['paperTokens', 'paperLatency', 'paperGpus'],
  rows: new Map<string, (number | null)[]>([
    ['GPT-4o (snapshot unspecified)', [41.2, 4.4, 63.9, 1.5, 32.1, 56.5, 11.5, 59.6, null, null]],
    ['Gemini-1.5-Pro (snapshot unspecified)', [38.7, 13.0, 61.1, 1.6, 24.7, 45.3, 16.0, 55.9, null, null]],
    ['Claude-3.5-Sonnet (snapshot unspecified)', [41.0, 4.8, 61.4, 1.1, 29.0, 39.2, 9.9, 65.3, null, null]],
    ['ShowUI-2B', [42.8, 11.8, null, null, 15.2, 62.5, 15.7, 25.3, 0.6, 1.0]],
    ['UI-TARS-7B', [47.0, 19.7, 64.8, 3.1, 33.8, 40.5, 21.4, 58.0, 1.7, 1.0]],
  ]),
};

const tracks = { element, layout, action };

export function includePaper(track: keyof typeof tracks, rows: LeaderboardRow[]): LeaderboardRow[] {
  const { checked, added, rows: paper } = tracks[track];
  const pending = new Set(paper.keys());
  const seen = new Set<string>();
  const combined = rows.map(row => {
    const key = JSON.stringify([row.model, row.setting]);
    if (seen.has(key)) throw Error('Duplicate UI-Vision run for ' + row.model);
    seen.add(key);
    const cells = row.setting ? undefined : paper.get(row.model);
    if (!cells) return row;
    if (cells.length !== checked.length + added.length) throw Error('Incomplete UI-Vision supplement');
    for (const [i, name] of checked.entries()) {
      const value = name === 'score' ? row.score : row.metrics?.[name] ?? null;
      if (value !== cells[i]) throw Error('UI-Vision paper and README differ for ' + row.model + ' on ' + name);
    }
    const metrics = { ...row.metrics };
    for (const [i, name] of added.entries()) {
      const value = cells[checked.length + i];
      if (value === null) continue;
      if (!Number.isFinite(value) || name in metrics) throw Error('Review UI-Vision measure ' + name);
      metrics[name] = value;
    }
    pending.delete(row.model);
    return { ...row, metrics };
  });
  if (pending.size) throw Error('Missing UI-Vision paper rows: ' + [...pending].join(', '));
  return combined;
}
