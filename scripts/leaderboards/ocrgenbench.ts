import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://niceringnode.github.io/OCRGenBench/leaderboard/';
const FEED = 'https://niceringnode.github.io/OCRGenBench/leaderboard/';

const board: Leaderboard = {
  benchmark: 'ocrgenbench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
    'SD-3.5-Large': 'stable-diffusion-3-5-large',
  },
  parts: {
    gsa: { name: 'General Semantic Alignment', group: 'Dimension' },
    pec: { name: 'Perceptual Editing Consistency', group: 'Dimension' },
    rsf: { name: 'Robustness and Structural Fidelity', group: 'Dimension' },
    modern_doc: { name: 'Modern Document', group: 'Category' },
    hist_doc: { name: 'Historical Document', group: 'Category' },
    handwriting: { name: 'Handwriting', group: 'Category' },
    scene_text: { name: 'Scene Text', group: 'Category' },
    artistic_text: { name: 'Artistic Text', group: 'Category' },
    slide: { name: 'Slide', group: 'Category' },
    poster: { name: 'Poster', group: 'Category' },
    layout_text: { name: 'Layout-Aware Text', group: 'Category' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const allTables = tables(html);
    const main = allTables.find((t) => t[0]?.some((c) => /^OCRGenScore\b/i.test(c.text)) && t[0]?.some((c) => /^GSA\b/i.test(c.text)));
    if (!main) throw new Error('OCRGenBench main leaderboard table not found');

    const catTable = allTables.find((t) => t[0]?.some((c) => /Modern document/i.test(c.text)) && t[0]?.some((c) => /^OCRGenScore\b/i.test(c.text)));
    const catByModel = new Map<string, Record<string, number>>();
    if (catTable) {
      const catCols: [string, number][] = [
        ['modern_doc', 5],
        ['hist_doc', 6],
        ['handwriting', 7],
        ['scene_text', 8],
        ['artistic_text', 9],
        ['slide', 10],
        ['poster', 11],
        ['layout_text', 12],
      ];
      for (const r of catTable.slice(1)) {
        if (r.length < 13) continue;
        const m = cleanModelName(r[1].text);
        const rec: Record<string, number> = {};
        for (const [k, idx] of catCols) {
          const v = num(r[idx]?.text);
          if (v !== undefined) rec[k] = v;
        }
        catByModel.set(m, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      if (r.length < 8) continue;
      const name = cleanModelName(r[1].text);
      const score = num(r[4]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const gsa = num(r[5]?.text);
      const pec = num(r[6]?.text);
      const rsf = num(r[7]?.text);
      if (gsa !== undefined) metrics.gsa = gsa;
      if (pec !== undefined) metrics.pec = pec;
      if (rsf !== undefined) metrics.rsf = rsf;
      Object.assign(metrics, catByModel.get(name) ?? {});

      const src = r[2]?.text ?? '';
      const row: LeaderboardRow = { model: name, score, metrics };
      if (/^open$/i.test(src)) row.open = true;
      else if (/^closed$/i.test(src)) row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No OCRGenBench rows parsed');
    return rows;
  },
};

export default board;
