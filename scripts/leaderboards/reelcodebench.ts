import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://mrakas.github.io/reelcode/#leaderboard';
const FEED = 'https://mrakas.github.io/reelcode/assets/tables.js';

interface ReelEntry {
  name: string;
  group: string;
  rank: number | null;
  v: number[];
  cost?: number;
}

interface ReelTables {
  recon: ReelEntry[];
  edit: ReelEntry[];
}

const board: Leaderboard = {
  benchmark: 'reelcodebench',
  url: URL,
  feed: FEED,
  headline: 'Overall reconstruction score (S_recon) from the default Reconstruction stage leaderboard, with Editing stage scores in parts.',
  terms: 'The benchmark authors publish this public leaderboard data on GitHub Pages under their repository and site terms.',
  parts: {
    rubric: { name: 'Rubric (R)', group: 'Reconstruction' },
    holistic: { name: 'Holistic (H)', group: 'Reconstruction' },
    edit: { name: 'Editing (S_edit)', group: 'Editing' },
    edit_completion: { name: 'Edit Completion (C)', group: 'Editing' },
    edit_keep: { name: 'Edit Keep Rate (K)', group: 'Editing' },
    edit_quality: { name: 'Edit Quality (Q)', group: 'Editing' },
  },
  stats: {
    ssim: { name: 'SSIM', unit: '%', better: 'higher' },
    dinov2: { name: 'DINOv2 Similarity', unit: '%', better: 'higher' },
    clip: { name: 'CLIP Similarity', unit: '%', better: 'higher' },
  },
  async fetch() {
    const js = await fetchText(FEED);
    const data = jsonAfter<ReelTables>(js, 'window.TABLES =');
    const editByName = new Map(data.edit.map((e) => [e.name.trim(), e]));

    const rows: LeaderboardRow[] = [];
    for (const r of data.recon) {
      const name = r.name?.trim();
      const score = r.v?.[0];
      if (!name || typeof score !== 'number') continue;

      const metrics: Record<string, number> = {};
      if (typeof r.v[1] === 'number') metrics.rubric = r.v[1];
      if (typeof r.v[7] === 'number') metrics.holistic = r.v[7];
      if (typeof r.v[12] === 'number') metrics.ssim = r.v[12];
      if (typeof r.v[13] === 'number') metrics.dinov2 = r.v[13];
      if (typeof r.v[14] === 'number') metrics.clip = r.v[14];

      const ed = editByName.get(name);
      if (ed?.v) {
        if (typeof ed.v[0] === 'number') metrics.edit = ed.v[0];
        if (typeof ed.v[1] === 'number') metrics.edit_completion = ed.v[1];
        if (typeof ed.v[2] === 'number') metrics.edit_keep = ed.v[2];
        if (typeof ed.v[3] === 'number') metrics.edit_quality = ed.v[3];
      }

      const row: LeaderboardRow = {
        model: guardSnapshot(name),
        score,
        metrics,
      };
      if (typeof r.cost === 'number') row.cost = r.cost;
      if (/^open/i.test(r.group)) row.open = true;
      else if (/^closed/i.test(r.group)) row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No ReelCodeBench rows parsed');
    return rows;
  },
};

export default board;
