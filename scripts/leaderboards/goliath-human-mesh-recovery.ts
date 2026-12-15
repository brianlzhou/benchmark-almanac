// Goliath human mesh recovery. SAM 3D Body, Table 3.
// Only the Goliath columns belong here. The adjacent Synthetic columns have a separate benchmark.
// The authors call the full-dataset setting an in-domain upper bound.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = "https://arxiv.org/html/2602.15989";
const id = "goliath-human-mesh-recovery";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"S8.T3\"", ">Goliath</td>", "MPJPE is computed on 24 SMPL keypoints.", "3DB-H leverages the commonly used ViT-H (632M) backbone", "we use ground truth camera intrinsics", "3DB-H Full dataset (Ours)"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const tables = flatInlinePaperTables(text).filter(t => t[0]?.includes('Goliath') && t[0]?.includes('Synthetic'));
  if (tables.length !== 1 || tables[0].length !== 7) throw new Error('Missing Goliath comparison');
  const [group, labels, ...models] = tables[0];
  const col = group.indexOf('Goliath');
  if (col !== 7 || group[col+1] !== 'Goliath' || labels[col] !== 'PVE \\downarrow' || labels[col+1] !== 'MPJPE \\downarrow') {
    throw new Error('Changed Goliath columns');
  }
  const expected = ['CameraHMR', 'PromptHMR', 'NLF', '3DB-H Leave-one-out', '3DB-H Full dataset'];
  const rows: LeaderboardRow[] = models.map((r, j) => {
    if (!r[0].startsWith(expected[j] + ' ') || r.length !== group.length || ![r[col], r[col+1]].every(s => /^\d+\.\d$/.test(s))) {
      throw new Error('Changed Goliath run');
    }
    const model = j < 3 ? expected[j] : '3DB-H';
    const setting = j < 3 ? undefined : j === 3 ? 'Leave-one-out' : 'Full dataset, includes Goliath';
    return { model, setting, score: Number(r[col]), metrics: { mpjpe: Number(r[col+1]) } };
  });
  return checked(rows, 5);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://arxiv.org/html/2602.15989#S8.T3",
  feed,
  terms: "Published results from SAM 3D Body, Table 3 at https://arxiv.org/html/2602.15989. See the authors’ paper for terms and attribution.",
  headline: "Goliath per-vertex error with ground-truth camera intrinsics. Lower is better. The full-dataset 3DB-H model trained on Goliath, unlike the leave-one-out model.",
  stats: {
    mpjpe: { name: "Goliath MPJPE", unit: "score", better: "lower", note: "Mean per-joint position error across 24 SMPL keypoints." },
  },
  async fetch() {
    return parsePaper(await paperHtml(feed));
  },
} satisfies Leaderboard;
