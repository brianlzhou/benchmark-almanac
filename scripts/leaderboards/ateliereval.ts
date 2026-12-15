import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.22645';

const MODEL_MAP: Record<string, string> = {
  'gpt-5.2': 'GPT-5.2',
  'gem-3': 'Gemini-3-Pro-Preview',
  'cl-4.5': 'claude-sonnet-4-5-20250929',
  'gpt-4.1': 'GPT-4.1',
  'gem-2': 'Gemini-2.0-Flash',
  'qwen-l': 'Qwen3-VL-235B',
  'gpt-4n': 'GPT-4.1-nano',
  'qwen-s': 'Qwen3-VL-8B',
};

const board: Leaderboard = {
  benchmark: 'ateliereval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 4 overall objective image alignment score (%) across 360 text-to-image prompting tasks and four T2I backends (nBanana, GI-1, Flux Pro, SDXL) under Novice and Skilled prompting strategies.',
  parts: {
    nBanana: { name: 'nBanana Obj', unit: '%', better: 'higher' },
    gi1: { name: 'GI-1 Obj', unit: '%', better: 'higher' },
    fluxPro: { name: 'Flux Pro Obj', unit: '%', better: 'higher' },
    sdxl: { name: 'SDXL Obj', unit: '%', better: 'higher' },
  },
  stats: {
    promptObj: { name: 'Prompt Objective', unit: '%', better: 'higher' },
    promptSubj: { name: 'Prompt Subjective (1-5)', unit: 'score', better: 'higher' },
    imageSubj: { name: 'Image Subjective (1-5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));
    if (!t4) throw new Error('ateliereval: Table 4 not found');

    const headers = t4.rows[1] ?? [];
    const findRow = (c0: string, c1: string) =>
      t4.rows.find((r) => (r[0] ?? '').trim().toLowerCase() === c0 && (r[1] ?? '').trim().toLowerCase() === c1);

    const promptObjRow = findRow('prompt', 'obj.');
    const promptSubjRow = findRow('prompt', 'subj.');
    const imageObjRow = findRow('image', 'obj.');
    const imageSubjRow = findRow('image', 'subj.');
    const nBananaRow = findRow('nbanana', 'obj.');
    const gi1Row = findRow('gi-1', 'obj.');
    const fluxRow = findRow('flux pro', 'obj.');
    const sdxlRow = findRow('sdxl', 'obj.');
    if (!imageObjRow) throw new Error('ateliereval: Image Obj row not found');

    const out: LeaderboardRow[] = [];
    for (let ci = 2; ci < headers.length; ci++) {
      const colLabel = (headers[ci] ?? '').trim();
      if (!colLabel || /^Human$/i.test(colLabel)) continue;
      const setting = ci <= 10 ? 'novice' : 'skilled';
      const score = firstNum(imageObjRow[ci]);
      if (score === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[colLabel.toLowerCase()] ?? colLabel);
      const metrics: Record<string, number> = {};
      const add = (k: string, row: string[] | undefined) => {
        const v = firstNum(row?.[ci]);
        if (v !== undefined) metrics[k] = v;
      };
      add('nBanana', nBananaRow);
      add('gi1', gi1Row);
      add('fluxPro', fluxRow);
      add('sdxl', sdxlRow);
      add('promptObj', promptObjRow);
      add('promptSubj', promptSubjRow);
      add('imageSubj', imageSubjRow);

      out.push({
        model,
        setting,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
