import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.13062';

const MODEL_MAP: Record<string, string> = {
  'flux.1 kontext dev': 'FLUX.1 Kontext [dev]',
  'flux.2 dev': 'FLUX.2 [dev]',
  'wan2.7-image': 'Wan 2.7 Image',
  'qwen-image-edit-2511': 'Qwen-Image-Edit-2511',
  'nano banana pro': 'Nano Banana Pro',
};

const board: Leaderboard = {
  benchmark: 'edit-compass-and-editreward-compass',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 (English) and Table 4 (Chinese) Edit-Compass Overall AVG rubric scores (scaled from 0-5 to 0-100%) across 29 image editing models spanning six instruction-editing categories.',
  headline: 'Unweighted mean of Table 3 (English) and Table 4 (Chinese) Edit-Compass Overall AVG scores, scaled from the 0-5 rubric to 0-100%.',
  aliases: {
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
  },
  parts: {
    enOverall: { name: 'English Overall', unit: '%', better: 'higher' },
    zhOverall: { name: 'Chinese Overall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3:/i.test(t.caption.trim()));
    const t4 = tables.find((t) => /^Table\s*4:/i.test(t.caption.trim()));
    if (!t3 || !t4) throw new Error('edit-compass-and-editreward-compass: Tables 3-4 not found');

    const zhByModel = new Map<string, number>();
    for (const r of t4.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const avg = firstNum(r[20]);
      if (raw && !isRefRow(raw) && avg !== undefined) {
        zhByModel.set(raw.toLowerCase(), avg);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const enAvg = firstNum(r[20]);
      const zhAvg = zhByModel.get(raw.toLowerCase());
      if (enAvg === undefined || zhAvg === undefined) continue;

      const model = MODEL_MAP[raw.toLowerCase()] ?? raw;
      const enOverall = round(enAvg * 20, 2);
      const zhOverall = round(zhAvg * 20, 2);
      const score = round((enOverall + zhOverall) / 2, 2);

      out.push({
        model,
        score,
        metrics: { enOverall, zhOverall },
      });
    }
    return out;
  },
};

export default board;
