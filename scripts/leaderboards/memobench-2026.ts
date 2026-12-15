// MemoBench evaluates visual memory in video world generation models under a disappear-and-reappear paradigm.
// Reads the official static Hugging Face Space HTML table, reporting Object Revisit Score (ORS, scaled to %) as the headline score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/tonyc54/MemoBench_Leaderboard';
const FEED = `${SPACE}/raw/main/index.html`;

const board: Leaderboard = {
  benchmark: 'memobench-2026',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space static HTML leaderboard, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Object Revisit Score (ORS, scaled from 0 to 1 into percent) measuring disappear-and-reappear memory, with visual quality, consistency, fidelity, and control metrics in stats.',
  aliases: {
    HunyuanWorldPlay: 'hy-worldplay',
  },
  stats: {
    visQual: { name: 'Visual quality', unit: '%', better: 'higher' },
    motSmooth: { name: 'Motion smoothness', unit: '%', better: 'higher' },
    objConsist: { name: 'Object identity consistency', unit: '%', better: 'higher' },
    geo3dConsist: { name: '3D geometric consistency', unit: '%', better: 'higher' },
    psnr: { name: 'PSNR', unit: 'score', better: 'higher' },
    ssim: { name: 'SSIM', unit: 'score', better: 'higher' },
    lpips: { name: 'LPIPS', unit: 'score', better: 'lower' },
    camCtrl: { name: 'Camera controllability', unit: '%', better: 'higher' },
    imgReward: { name: 'ImageReward', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const [tbl] = tables(html);
    if (!tbl || tbl.length < 5) throw new Error('MemoBench leaderboard table missing');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      if (r.length < 11) continue;
      const rawName = r[0].text.trim();
      const ors = Number(r[5].text.trim());
      if (!rawName || !Number.isFinite(ors)) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['visQual', 1],
        ['motSmooth', 2],
        ['objConsist', 3],
        ['geo3dConsist', 4],
        ['psnr', 6],
        ['ssim', 7],
        ['lpips', 8],
        ['camCtrl', 9],
        ['imgReward', 10],
      ];
      for (const [key, idx] of cols) {
        const v = Number(r[idx].text.trim());
        if (Number.isFinite(v)) metrics[key] = v;
      }

      // Guard bare "Veo" (version unspecified) so it cannot collapse onto a numbered Veo release.
      const model = /^Veo$/i.test(rawName) ? 'Veo (version unspecified)' : rawName;
      rows.push({
        model,
        score: round(ors * 100, 1),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`MemoBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
