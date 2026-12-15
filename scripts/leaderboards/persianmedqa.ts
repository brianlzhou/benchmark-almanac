// PersianMedQA. Use Table 4's reported averages directly, including
// rounding and instruction failures. Figure 7 lists only 19 models and
// orders them differently. Figure 7 and the Dorna citation specify Instruct.
// Join by label. Values were independently checked
// against OCR on all 437 chart cells. Recheck both sources on PDF change.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const feed = 'https://aclanthology.org/2026.lrec-1.342.pdf';
const digest = '9bbee8efd41eccf24fd8558f3f8b8ad91b6aad215c17fc7aa2166db47d28ee97';
const parts = {
  persian: { name: 'Persian', group: 'Language' },
  english: { name: 'English', group: 'Language' },
  cardiology: { name: 'Cardiology', group: 'Specialty · Figure 7' },
  dermatology: { name: 'Dermatology', group: 'Specialty · Figure 7' },
  ent: { name: 'ENT', group: 'Specialty · Figure 7' },
  endocrinology: { name: 'Endocrinology', group: 'Specialty · Figure 7' },
  ethics: { name: 'Ethics', group: 'Specialty · Figure 7' },
  gastroenterology: { name: 'Gastroenterology', group: 'Specialty · Figure 7' },
  gynecology: { name: 'Gynecology', group: 'Specialty · Figure 7' },
  hematology: { name: 'Hematology and oncology', group: 'Specialty · Figure 7' },
  infectious: { name: 'Infectious diseases', group: 'Specialty · Figure 7' },
  nephrology: { name: 'Nephrology', group: 'Specialty · Figure 7' },
  neurology: { name: 'Neurology', group: 'Specialty · Figure 7' },
  ophthalmology: { name: 'Ophthalmology', group: 'Specialty · Figure 7' },
  orthopedics: { name: 'Orthopedics', group: 'Specialty · Figure 7' },
  pathology: { name: 'Pathology', group: 'Specialty · Figure 7' },
  pediatrics: { name: 'Pediatrics', group: 'Specialty · Figure 7' },
  pharmacology: { name: 'Pharmacology', group: 'Specialty · Figure 7' },
  psychiatry: { name: 'Psychiatry', group: 'Specialty · Figure 7' },
  pulmonology: { name: 'Pulmonology', group: 'Specialty · Figure 7' },
  radiology: { name: 'Radiology', group: 'Specialty · Figure 7' },
  rheumatology: { name: 'Rheumatology', group: 'Specialty · Figure 7' },
  statistics: { name: 'Statistics', group: 'Specialty · Figure 7' },
  surgery: { name: 'Surgery', group: 'Specialty · Figure 7' },
  urology: { name: 'Urology', group: 'Specialty · Figure 7' },
};
const stats = {};
const data: [string, number[]][] = [
  [
    'GPT-4.1',
    [
      81.9, 83.09, 80.71, 82.7, 90.4, 84.1, 85.2, 81.1, 82.4, 82.8, 81.7, 80.1, 80.9, 88.6, 83.2, 78.6, 94.3, 85.0,
      93.5, 85.1, 78.7, 86.5, 89.7, 76.3, 74.6, 78.9,
    ],
  ],
  [
    'Gemini-2.5-Flash-Preview (snapshot unspecified)',
    [
      80.73, 82.37, 79.09, 75.0, 88.5, 84.1, 82.2, 83.8, 77.3, 80.3, 85.9, 78.9, 81.5, 82.7, 84.8, 81.1, 93.4, 84.3,
      94.1, 87.9, 73.8, 86.5, 89.7, 74.4, 77.0, 77.8,
    ],
  ],
  [
    'Claude-3.7-Sonnet',
    [
      76.28, 75.19, 77.37, 70.0, 80.5, 75.4, 68.5, 77.2, 70.9, 75.9, 76.8, 70.4, 76.6, 77.2, 74.1, 69.8, 88.9, 76.7,
      88.6, 80.5, 72.0, 81.1, 81.3, 71.5, 68.8, 66.5,
    ],
  ],
  [
    'GPT-4.1-Mini',
    [
      75.93, 74.76, 77.1, 69.0, 79.5, 72.0, 77.5, 77.0, 76.5, 75.4, 75.4, 66.9, 69.8, 82.7, 60.8, 69.7, 89.4, 73.3,
      91.8, 79.9, 71.3, 78.5, 86.8, 71.2, 69.6, 68.4,
    ],
  ],
  [
    'Gemini-2.0-Flash (snapshot unspecified)',
    [
      75.68, 76.86, 74.5, 69.6, 85.9, 77.1, 74.0, 81.1, 71.4, 77.1, 73.9, 69.3, 72.2, 77.2, 75.2, 75.1, 91.6, 78.6,
      92.9, 82.8, 73.8, 79.8, 77.9, 73.7, 72.6, 69.0,
    ],
  ],
  [
    'DeepSeek-Chat-V3 (snapshot unspecified)',
    [
      70.67, 68.05, 73.3, 64.4, 71.0, 70.1, 63.6, 70.9, 59.0, 68.4, 71.0, 65.2, 61.7, 71.7, 60.7, 64.2, 85.2, 70.0,
      83.7, 74.2, 63.4, 71.4, 71.3, 67.9, 60.9, 60.4,
    ],
  ],
  [
    'LLaMA-3.1-405B-Instruct',
    [
      70.25, 67.02, 73.49, 57.8, 66.9, 67.1, 62.5, 73.4, 64.2, 67.0, 71.6, 61.1, 64.6, 70.8, 57.8, 62.8, 82.7, 65.9,
      85.9, 78.9, 62.9, 73.1, 64.7, 69.1, 62.5, 59.3,
    ],
  ],
  [
    'LLaMA-4-Maverick',
    [
      69.27, 66.79, 71.75, 55.0, 72.8, 66.5, 62.0, 68.4, 59.0, 63.4, 71.0, 62.6, 62.3, 72.6, 62.2, 67.0, 83.1, 67.5,
      82.6, 75.3, 64.0, 73.7, 69.3, 64.8, 60.9, 61.0,
    ],
  ],
  [
    'LLaMA-3.3-70B-Instruct',
    [
      67.8, 66.63, 68.96, 60.7, 66.7, 70.1, 60.9, 74.3, 71.4, 68.6, 71.8, 58.2, 61.7, 71.3, 59.2, 61.2, 82.4, 65.5,
      84.1, 76.4, 67.1, 65.0, 73.5, 60.3, 61.1, 58.5,
    ],
  ],
  [
    'Qwen2.5-72B-Instruct',
    [
      67.72, 65.17, 70.26, 56.5, 69.9, 66.9, 58.6, 71.6, 60.5, 66.1, 67.6, 61.8, 57.4, 72.8, 58.4, 59.7, 82.8, 63.6,
      85.9, 72.4, 58.5, 72.4, 71.3, 69.9, 58.1, 53.2,
    ],
  ],
  ['LLaMA-4-Scout', [66.21, 63.29, 69.12]],
  [
    'Mistral-Saba',
    [
      62.45, 61.85, 63.04, 56.0, 64.1, 59.9, 56.8, 64.9, 58.8, 61.9, 61.3, 51.8, 55.6, 69.3, 57.6, 57.7, 81.1, 59.8,
      83.5, 71.3, 55.5, 67.5, 60.3, 64.7, 56.7, 60.2,
    ],
  ],
  [
    'Gemma-3-27B-IT',
    [
      60.9, 59.06, 62.74, 50.0, 60.9, 59.2, 48.5, 75.7, 50.4, 62.7, 54.9, 53.0, 53.7, 58.9, 60.0, 54.7, 73.6, 57.9,
      78.8, 70.1, 58.5, 66.9, 59.6, 60.3, 53.5, 52.6,
    ],
  ],
  [
    'Claude-3.5-Haiku',
    [
      59.55, 57.16, 61.94, 49.4, 60.4, 59.3, 54.9, 74.7, 52.2, 58.0, 58.1, 50.0, 49.1, 63.9, 51.9, 51.6, 73.3, 57.4,
      75.0, 65.8, 53.7, 61.7, 57.3, 54.5, 51.9, 46.2,
    ],
  ],
  ['GPT-4.1-Nano', [57.95, 51.32, 64.59]],
  [
    'Gemma-3-12B-IT',
    [
      55.03, 52.22, 57.85, 46.4, 47.4, 54.8, 49.7, 63.5, 50.4, 57.0, 47.9, 48.2, 45.1, 50.5, 41.6, 49.8, 70.5, 49.7,
      71.8, 63.8, 51.2, 54.0, 53.7, 53.2, 46.3, 46.2,
    ],
  ],
  ['Qwen2.5-7B-Instruct', [49.14, 39.99, 58.29]],
  ['Mixtral-8x22B-Instruct', [48.82, 36.78, 60.85]],
  [
    'Aya-Expanse-8B',
    [
      45.09, 40.6, 49.58, 31.7, 46.7, 46.7, 30.4, 53.2, 30.6, 47.3, 36.8, 36.3, 37.1, 37.0, 32.6, 43.3, 52.3, 37.1,
      51.1, 50.5, 40.0, 44.0, 41.3, 44.2, 38.1, 31.9,
    ],
  ],
  [
    'Meditron3-8B',
    [
      44.34, 38.67, 50.0, 28.9, 33.7, 44.9, 33.2, 44.3, 36.6, 45.7, 42.6, 37.4, 41.7, 31.5, 37.0, 36.3, 51.4, 37.9,
      43.5, 44.2, 38.3, 33.1, 41.3, 40.6, 36.7, 26.9,
    ],
  ],
  ['Mistral-Nemo', [43.94, 36.23, 51.64]],
  ['Meditron3-Qwen2.5-7B', [43.84, 37.62, 50.06]],
  [
    'Dorna2-LLaMA-3.1-8B-Instruct',
    [
      43.06, 34.87, 51.24, 28.9, 34.9, 41.9, 31.5, 32.9, 32.1, 39.5, 34.8, 34.4, 36.6, 21.9, 26.7, 36.3, 46.1, 37.9,
      39.7, 36.3, 33.7, 35.4, 33.3, 37.0, 31.7, 27.5,
    ],
  ],
  [
    'Cohere-Command-R7B',
    [
      42.3, 38.77, 45.84, 32.2, 39.6, 46.1, 41.3, 48.1, 35.1, 39.3, 40.0, 38.5, 37.7, 34.7, 42.2, 36.3, 46.5, 40.7,
      45.7, 46.8, 36.6, 32.0, 44.0, 37.6, 33.0, 30.8,
    ],
  ],
  ['Gemma-3-4B-IT', [39.06, 35.87, 42.25]],
  ['Mistral-7B-Instruct (version unspecified)', [38.09, 28.74, 47.44]],
  ['LLaMA-3.2-3B-Instruct', [37.28, 29.43, 45.13]],
  ['Meditron3-Qwen2.5-14B', [36.94, 20.51, 53.36]],
  ['LLaMA-3.1-8B-Instruct', [36.16, 30.85, 41.46]],
  [
    'Internistai',
    [
      35.09, 21.85, 48.34, 16.1, 26.0, 21.6, 24.5, 27.8, 20.9, 26.6, 18.7, 21.1, 18.3, 14.6, 19.3, 26.5, 27.2, 21.9,
      14.7, 21.1, 19.4, 21.7, 21.3, 29.7, 21.2, 19.2,
    ],
  ],
  ['Meditron3-Gemma2-2B', [31.21, 27.44, 34.97]],
  ['Medicine-LLM', [29.03, 24.85, 33.21]],
  ['BioMistral-7B', [28.57, 25.76, 31.38]],
  ['LLaMA-3.2-1B-Instruct', [25.96, 26.44, 25.48]],
  ['Aya-23-8B', [25.62, 27.77, 23.47]],
  ['PersianMind-1.0', [24.69, 24.22, 25.17]],
  ['MedAlpaca-7B', [17.78, 15.18, 20.38]],
  ['Meditron-7B', [4.59, 3.28, 5.9]],
  ['Meditron3-Gemma2-9B', [3.9, 2.41, 5.39]],
  ['MedAlpaca-13B', [1.79, 1.41, 2.16]],
  ['PersianLLaMA-13B', [0.0, 0.0, 0.0]],
];
export function persianRows(): LeaderboardRow[] {
  const keys = [...Object.keys(parts), ...Object.keys(stats)];
  return data.map(([model, [score, ...v]]) => {
    if (v.length !== keys.length && v.length !== 2) throw Error('Incomplete persianmedqa row');
    return { model, score, metrics: Object.fromEntries(v.map((n, i) => [keys[i], n])) };
  });
}
const board: Leaderboard = {
  benchmark: 'persianmedqa',
  url: 'https://aclanthology.org/2026.lrec-1.342/',
  feed,
  static: 'paper',
  terms: 'Ranjbar Kalahroodi et al. publish Table 4 and Figure 7 in their LREC 2026 paper.',
  headline:
    'Table 4 averages Persian and English accuracy on 5,236 test questions. Figure 7 adds 23 specialties for 19 models without labeling the language.',
  parts,
  stats,
  async fetch() {
    return chartRows(feed, digest, persianRows());
  },
};
export default board;
