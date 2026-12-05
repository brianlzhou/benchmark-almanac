// Embedded Arena (arXiv:2606.16190, NeurIPS 2026 Spotlight, UW Ubicomp Lab): hardware-in-the-loop edge MCU
// optimization arena. Reads the live MAX78000 Object Detection Leaderboard (best on-device COCO mAP50-95 for
// YOLO11) directly from the official project site, keeping HIL, Documentation and Score-only settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://ubicomplab.github.io/embedded-arena/';

const CONDITION_LABEL: Record<string, string> = {
  HIL: 'Hardware-in-the-Loop, high thinking',
  Doc: 'Documentation only, high thinking',
  Score: 'Score only, high thinking',
};

const board: Leaderboard = {
  benchmark: 'embedded-arena',
  url: `${PAGE}#leaderboard`,
  feed: `${PAGE} (MAX78000 Object Detection Leaderboard section)`,
  terms: 'UW Ubicomp Lab publishes the Embedded Arena leaderboard publicly on GitHub Pages with no terms restricting automated reading.',
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Claude Opus 4.7': 'claude-opus-4-7',
    'GPT-5.4': 'gpt-5-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const lbMatch = html.match(/<section[^>]*id="leaderboard"[\s\S]*?<\/section>/i);
    if (!lbMatch) throw new Error('Embedded Arena #leaderboard section not found');

    const rows: LeaderboardRow[] = [];
    const re = /data-tt="([^"]+)"\s+data-tv="([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(lbMatch[0])) !== null) {
      const tt = m[1].replace(/&middot;/g, '·').replace(/&nbsp;/g, ' ').trim();
      const tv = m[2].replace(/&nbsp;/g, ' ').trim();
      const parts = tt.split('·').map((s) => s.trim());
      if (parts.length < 2) continue;
      const model = parts[0];
      const cond = parts[1];
      const setting = CONDITION_LABEL[cond] ?? cond;

      if (/failed/i.test(tv)) {
        rows.push({ model, setting, score: 0 });
      } else {
        const numM = tv.match(/(\d+(?:\.\d+)?)%/);
        if (!numM) continue;
        rows.push({ model, setting, score: Number(numM[1]) });
      }
    }

    if (rows.length < 3) throw new Error(`Embedded Arena parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
