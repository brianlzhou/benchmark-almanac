// CompBench instruction-guided image editing, paper 2505.12200v4, Figure 6(b).
// Both the project's README and the figure caption identify all nine editing tasks.
// Transcribe the printed Overall Score. No scale conversion or averaging of task columns.
import { createHash } from 'node:crypto';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const page = 'https://comp-bench.github.io/';
const images = page + 'static/images/';
const feed = images + 'overall_ranking.png';

// Published column order in the three tables below Experimental Results.
// The first two CLIP measures cover foreground. PSNR, SSIM and LPIPS cover background.
const visual = [
  ['LcT', 'LC-T', 'Local CLIP text score for instruction following.'],
  ['LcI', 'LC-I', 'Local CLIP image similarity to the reference edit.'],
  ['Psnr', 'PSNR (dB)', 'Peak signal-to-noise ratio in decibels.'],
  ['Ssim', 'SSIM', 'Structural similarity to the original background.'],
  ['Lpips', 'LPIPS', 'Perceptual distance from the original background.'],
] as const;
const judges = [
  ['Gpt', 'GPT-4o', 'GPT-4o rating on a 0 to 10 scale.'],
  ['Qwen', 'Qwen2.5-VL-72B', 'Qwen2.5-VL-72B rating on a 0 to 10 scale.'],
  ['Human', 'Human', 'Human annotator rating on a 0 to 10 scale.'],
  ['Avg', 'Average', 'The authors’ published average rating for this task.'],
] as const;
const parts: Record<string, BoardPart> = {};
for (const [prefix, group, fields] of [
  ['local', 'Local editing', visual],
  ['multiObject', 'Multi-object editing', visual],
  ['implicit', 'Implicit reasoning', visual],
  ['turn1', 'Multi-turn editing, turn 1', visual],
  ['turn2', 'Multi-turn editing, turn 2', visual],
  ['action', 'Action editing', judges],
  ['location', 'Location editing', judges],
  ['viewpoint', 'Viewpoint editing', judges],
] as const) {
  for (const [suffix, name, note] of fields) {
    parts[prefix + suffix] = { name, group, note, unit: 'score', better: suffix === 'Lpips' ? 'lower' : 'higher' };
  }
}
const fields = Object.keys(parts);

// Each line contains the chart label and its score, then one array per table (Tables 2, 3 and 4).
// HQ-Edit and CosXL-Edit switch positions in Table 3. Match by name across all tables.
// prettier-ignore
const published: [string, number, number[], number[], number[]][] = [
  ['Bagel', 4.76,
    [21.059, 0.838, 27.692, 0.935, 0.045, 20.856, 0.883, 26.849, 0.932, 0.051, 19.719, 0.874, 28.891, 0.919, 0.052],
    [20.060, 0.852, 28.959, 0.949, 0.036, 20.007, 0.850, 23.941, 0.897, 0.085],
    [6.899, 5.056, 6.629, 6.195, 7.137, 6.233, 6.219, 6.530, 5.193, 3.892, 4.663, 4.583],
  ],
  ['Qwen-Image-Edit', 4.32,
    [21.522, 0.828, 24.968, 0.892, 0.072, 20.722, 0.864, 23.492, 0.826, 0.103, 20.046, 0.859, 22.815, 0.775, 0.124],
    [20.468, 0.845, 24.863, 0.846, 0.088, 20.584, 0.838, 20.814, 0.783, 0.151],
    [6.910, 5.382, 6.764, 6.352, 7.055, 5.096, 4.658, 5.603, 6.193, 4.470, 6.181, 5.615],
  ],
  ['FLUX.1 Kontext', 4.27,
    [21.328, 0.821, 25.613, 0.941, 0.050, 21.020, 0.868, 26.278, 0.952, 0.048, 19.596, 0.867, 25.401, 0.932, 0.061],
    [20.634, 0.845, 26.193, 0.954, 0.046, 20.620, 0.840, 22.417, 0.907, 0.094],
    [5.169, 3.202, 4.517, 4.296, 3.000, 3.110, 3.836, 3.315, 3.471, 2.373, 3.108, 2.984],
  ],
  ['Step1X-Edit', 3.72,
    [20.495, 0.817, 23.372, 0.882, 0.078, 20.459, 0.861, 23.782, 0.886, 0.078, 19.175, 0.847, 23.408, 0.869, 0.083],
    [19.873, 0.833, 23.802, 0.888, 0.078, 19.754, 0.834, 21.016, 0.832, 0.125],
    [6.270, 3.944, 5.348, 5.187, 5.041, 4.479, 4.786, 4.769, 2.470, 1.205, 0.663, 1.446],
  ],
  ['GoT', 3.28,
    [20.268, 0.807, 24.675, 0.889, 0.067, 20.225, 0.827, 22.486, 0.842, 0.108, 19.246, 0.821, 24.889, 0.860, 0.088],
    [19.833, 0.815, 24.840, 0.891, 0.067, 19.832, 0.809, 23.487, 0.855, 0.107],
    [3.337, 1.989, 3.134, 2.820, 3.625, 3.192, 3.164, 3.327, 0.916, 0.675, 0.446, 0.679],
  ],
  ['Smart-edit-7B', 3.15,
    [19.999, 0.799, 24.389, 0.761, 0.074, 20.186, 0.825, 24.886, 0.745, 0.076, 19.740, 0.831, 23.060, 0.732, 0.096],
    [19.595, 0.813, 24.653, 0.740, 0.080, 19.571, 0.808, 23.383, 0.723, 0.104],
    [4.233, 1.607, 4.348, 3.396, 3.890, 2.875, 3.505, 3.423, 2.169, 0.590, 0.410, 1.056],
  ],
  ['MagicBrush', 2.94,
    [20.051, 0.798, 23.429, 0.741, 0.090, 20.004, 0.821, 24.176, 0.738, 0.081, 19.498, 0.826, 22.143, 0.714, 0.106],
    [19.564, 0.811, 24.099, 0.731, 0.089, 19.694, 0.809, 21.294, 0.683, 0.133],
    [3.511, 1.449, 3.584, 2.848, 4.603, 2.260, 3.717, 3.527, 0.892, 0.410, 0.108, 0.470],
  ],
  ['AnyEdit', 2.80,
    [19.994, 0.797, 22.812, 0.716, 0.124, 20.257, 0.810, 23.493, 0.710, 0.116, 19.572, 0.816, 20.276, 0.639, 0.191],
    [19.858, 0.812, 23.398, 0.711, 0.113, 20.061, 0.806, 20.001, 0.633, 0.189],
    [3.750, 0.978, 3.168, 2.632, 5.068, 2.479, 4.178, 3.908, 1.687, 0.783, 0.072, 0.847],
  ],
  ['UltraEdit', 2.59,
    [19.690, 0.787, 22.932, 0.741, 0.143, 20.081, 0.810, 22.725, 0.732, 0.152, 18.289, 0.786, 23.362, 0.717, 0.142],
    [19.816, 0.793, 23.065, 0.737, 0.151, 20.015, 0.793, 19.927, 0.666, 0.208],
    [4.449, 1.807, 4.235, 3.497, 4.014, 2.055, 3.410, 3.160, 0.494, 0.706, 0, 0.400],
  ],
  ['HIVE-c', 2.41,
    [19.226, 0.773, 21.732, 0.689, 0.147, 19.904, 0.798, 21.854, 0.676, 0.144, 18.888, 0.787, 22.167, 0.666, 0.144],
    [19.922, 0.789, 21.331, 0.660, 0.154, 19.964, 0.779, 18.350, 0.590, 0.217],
    [3.977, 1.596, 3.797, 3.123, 4.192, 2.470, 3.558, 3.407, 2.193, 0.675, 0.145, 1.004],
  ],
  ['InstructPix2pix', 2.32,
    [19.269, 0.778, 21.828, 0.706, 0.124, 20.050, 0.804, 20.534, 0.671, 0.152, 18.981, 0.794, 21.813, 0.683, 0.125],
    [19.617, 0.786, 21.361, 0.682, 0.134, 19.856, 0.777, 17.764, 0.573, 0.233],
    [3.047, 1.124, 3.101, 2.424, 3.425, 2.167, 2.859, 2.817, 0.699, 0.482, 0.036, 0.406],
  ],
  ['CosXL-Edit', 2.28,
    [19.068, 0.778, 20.809, 0.712, 0.148, 19.606, 0.807, 21.068, 0.698, 0.153, 18.003, 0.800, 21.190, 0.683, 0.156],
    [19.670, 0.790, 20.292, 0.681, 0.167, 19.430, 0.769, 16.390, 0.566, 0.312],
    [4.270, 2.375, 3.966, 3.537, 5.479, 2.493, 4.517, 4.163, 1.916, 0.988, 0.301, 1.068],
  ],
  ['SEED-X', 2.17,
    [17.900, 0.780, 21.456, 0.805, 0.139, 19.418, 0.835, 21.166, 0.798, 0.148, 17.437, 0.782, 21.438, 0.790, 0.134],
    [19.576, 0.796, 21.049, 0.792, 0.153, 19.188, 0.769, 17.708, 0.629, 0.280],
    [2.270, 1.494, 1.685, 1.816, 3.028, 3.247, 2.771, 3.015, 2.241, 1.169, 0, 1.137],
  ],
  ['HIVE-w', 2.05,
    [19.804, 0.771, 19.903, 0.641, 0.198, 19.949, 0.782, 19.896, 0.624, 0.210, 18.590, 0.777, 20.261, 0.602, 0.219],
    [20.012, 0.781, 20.065, 0.622, 0.195, 20.389, 0.773, 17.315, 0.533, 0.270],
    [3.151, 1.764, 3.067, 2.661, 4.110, 2.192, 3.421, 3.241, 1.494, 0.283, 0.036, 0.604],
  ],
  ['MGIE', 1.49,
    [18.773, 0.764, 18.204, 0.639, 0.257, 20.102, 0.742, 15.380, 0.500, 0.354, 18.304, 0.795, 22.144, 0.719, 0.151],
    [19.194, 0.814, 18.473, 0.602, 0.246, 19.328, 0.803, 14.820, 0.493, 0.366],
    [1.921, 1.213, 1.797, 1.644, 1.726, 1.795, 1.728, 1.750, 0.205, 0.193, 0, 0.133],
  ],
  ['HQ-Edit', 0.17,
    [18.888, 0.734, 11.768, 0.411, 0.428, 19.401, 0.708, 13.032, 0.432, 0.400, 18.688, 0.766, 11.877, 0.387, 0.459],
    [19.364, 0.758, 12.384, 0.391, 0.410, 19.228, 0.753, 11.608, 0.351, 0.478],
    [1.449, 0.528, 1.033, 1.003, 1.425, 0.726, 1.079, 1.077, 0.470, 0.289, 0, 0.253],
  ],
];

function readRows(): LeaderboardRow[] {
  const rows = published.map(([label, score, local, turns, ratings]): LeaderboardRow => {
    const values = [...local, ...turns, ...ratings];
    if (
      local.length !== 15 ||
      turns.length !== 10 ||
      ratings.length !== 12 ||
      values.length !== fields.length ||
      values.some((value) => !Number.isFinite(value))
    )
      throw new Error('CompBench: incomplete task columns for ' + label);
    const metrics = Object.fromEntries(fields.map((key, i) => [key, values[i]]));
    // The project explicitly lists two settings of HIVE. It gives no release suffix for Step1X or Qwen.
    if (label === 'HIVE-c' || label === 'HIVE-w') return { model: 'HIVE', setting: label, score, metrics };
    const unknown = label === 'Step1X-Edit' || label === 'Qwen-Image-Edit';
    return { model: unknown ? label + ' (snapshot unspecified)' : label, score, metrics };
  });
  return checkedRows(rows, 16, 'CompBench');
}

const board: Leaderboard = {
  benchmark: 'compbench-edit',
  url: page,
  feed,
  static: 'paper',
  terms:
    'The CompBench authors publish the Overall Score chart and three result tables on the project page for their image editing paper.',
  headline:
    'Figure 6b reports the Overall Score across nine editing tasks for 15 models. The authors evaluate HIVE in two settings. Tables 2 to 4 give the individual measurements.',
  parts,
  async fetch() {
    const rows = await checkedImageRows(
      feed,
      'a42614047905a2171d738416a6d2b7d595ec393c8b2642561e5a8274cfed933e',
      readRows(),
    );
    // The remaining three images supply the task measures. Guard each against changes.
    for (const [file, hash] of [
      ['local_editing.jpg', '92220c43b886dde20ae261eaf26b4fec8de920454ec5befbd87bc2fccfd4a266'],
      ['multi-turn.jpg', '8a72c1d0e250fe4b9b61cf2516327232546ebdfab7ed5c9ddfb2a60f98304c21'],
      ['act_loc_view.jpg', '5065a3bd0a5dcbb148ff63e622c0cec2608b629bbc635ecffb8e961cfc9a987f'],
    ])
      await checkedImageRows(images + file, hash, []);
    const html = await fetchText(page);
    if (
      createHash('sha256').update(html).digest('hex') !==
      '410b2e5bdabf897e323212f4a4e75de67d9672dffceda97692aed0b3c2e1cc82'
    ) {
      throw new Error('CompBench: verify the editing benchmark and its model settings again');
    }
    return rows;
  },
};
export default board;
