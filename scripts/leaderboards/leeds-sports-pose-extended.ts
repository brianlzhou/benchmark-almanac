// SAM 3D Body, Table 2 (S8.T2), LSPET column PCK@0.05.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const release = 'https://raw.githubusercontent.com/facebookresearch/sam-3d-body/main/README.md';
const feed = 'https://arxiv.org/html/2602.15989';

export default {
  benchmark: 'leeds-sports-pose-extended',
  url: 'https://arxiv.org/abs/2602.15989',
  feed,
  host: 'SAM 3D Body team',
  static: 'paper',
  terms: 'The authors publish their paper and checkpoint comparison in the SAM 3D Body repository.',
  headline: 'SAM 3D Body reports the percentage of correct keypoints at a threshold of 0.05 on the Leeds Sports Pose Extended dataset.',
  stats: {
    releasePck: {
      name: 'Released checkpoint PCK at 0.05', unit: '%', better: 'higher',
      note: 'The November 2025 README gives 68.0 for DINOv3. The paper gives 67.8 for the same backbone.',
    },
  },
  async fetch() {
    const table = await sourceTable(feed, 'b303e80368cc110d8c44');
    const released = reviewedTable(markdownTables(await fetchText(release)), '73024f63947ee7154400');
    // Section 8.1 identifies the ViT-H and DINOv3 backbones. Keep the newer
    // paper value in the main comparison and the release measurement beside it.
    const checkpoint = new Map([['3DB-H', released[2]], ['3DB-DINOv3', released[1]]]);
    const rows = table.slice(2).flatMap(r => {
      const cell = r[12];
      if (cell === '–') return [];
      const model = r[1].startsWith('3DB-') ? 'SAM 3D Body (' + r[1].split(' ')[0] + ')' : r[1].split(' ')[0];
      const settings = [r[0] === 'video' ? 'Video' : 'Single image'];
      if (cell.includes('†')) settings.push('public checkpoint');
      if (r[1].includes('∗')) settings.push('trained on RICH');
      const entry = checkpoint.get(r[1].split(' ')[0]);
      if (entry && (entry[1] !== r[3] || entry[4] !== r[11])) throw new Error('SAM 3D Body checkpoint comparison changed');
      return [{ model, setting: settings.join(', '), score: numberIn(cell),
        ...(entry ? { metrics: { releasePck: numberIn(entry[5]) },
          link: 'https://github.com/facebookresearch/sam-3d-body#sam-3d-body-checkpoints' } : {}),
      }];
    });
    return checked(rows, 6);
  },
} satisfies Leaderboard;
