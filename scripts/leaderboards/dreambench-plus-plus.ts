// DreamBench++: human-aligned personalized image generation benchmark scored by CP * PF.
// Reads the main HTML leaderboard table on dreambenchplus.github.io. Fine-tuning and adapter methods
// (DreamBooth, IP-Adapter, Textual Inversion, BLIP-Diffusion) retain their method and backbone name so they
// stay in unlisted entries and never credit stock base diffusion models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://dreambenchplus.github.io/';

const board: Leaderboard = {
  benchmark: 'dreambench-plus-plus',
  url: `${PAGE}#leaderboard`,
  feed: `${PAGE} (static HTML leaderboard table)`,
  terms: 'Public GitHub Pages leaderboard published by the DreamBench++ authors. Robots.txt returns 404 and the site states no separate reuse restriction.',
  parts: {
    cpOverall: { name: 'Concept Preservation Overall', group: 'Concept Preservation', unit: 'score', better: 'higher' },
    cpAnimal: { name: 'Animal', group: 'Concept Preservation', unit: 'score', better: 'higher' },
    cpHuman: { name: 'Human', group: 'Concept Preservation', unit: 'score', better: 'higher' },
    cpObject: { name: 'Object', group: 'Concept Preservation', unit: 'score', better: 'higher' },
    cpStyle: { name: 'Style', group: 'Concept Preservation', unit: 'score', better: 'higher' },
    pfOverall: { name: 'Prompt Following Overall', group: 'Prompt Following', unit: 'score', better: 'higher' },
    pfPhoto: { name: 'Photorealistic', group: 'Prompt Following', unit: 'score', better: 'higher' },
    pfStyle: { name: 'Style', group: 'Prompt Following', unit: 'score', better: 'higher' },
    pfImaginative: { name: 'Imaginative', group: 'Prompt Following', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows.some((r) => r.some((c) => /Concept Preservation/i.test(c.text)) && r.some((c) => /CP/i.test(c.text))));
    if (!t) throw new Error('DreamBench++ leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t) {
      if (r.length < 12) continue;
      const method = r[0]?.text.trim();
      const t2i = r[1]?.text.trim();
      const score = num(r[11]?.text);
      if (!method || score === undefined) continue;
      // Emu2 is a standalone zero-shot subject-driven multimodal model; other entries are personalization methods on base backbones.
      const model = /^Emu2$/i.test(method) ? 'Emu2' : `${method} (${t2i})`;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['cpAnimal', 2],
        ['cpHuman', 3],
        ['cpObject', 4],
        ['cpStyle', 5],
        ['cpOverall', 6],
        ['pfPhoto', 7],
        ['pfStyle', 8],
        ['pfImaginative', 9],
        ['pfOverall', 10],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score, metrics });
    }
    if (rows.length < 5) throw new Error(`DreamBench++ expected >= 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
