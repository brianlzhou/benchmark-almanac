// VisualOverload evaluates vision-language models on 2,720 knowledge-free VQA items over densely populated scenes.
// Reads leaderboard.csv directly from the official Hugging Face Space paulgavrikov/visualoverload-submit.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/paulgavrikov/visualoverload-submit';
const FEED = `${SPACE}/raw/main/leaderboard.csv`;

const PARTS: [string, string, string, string][] = [
  ['Activity', 'activity', 'Activity', 'Category'],
  ['Attributes', 'attributes', 'Attributes', 'Category'],
  ['Counting', 'counting', 'Counting', 'Category'],
  ['OCR', 'ocr', 'OCR', 'Category'],
  ['Reasoning', 'reasoning', 'Reasoning', 'Category'],
  ['Scene', 'scene', 'Scene', 'Category'],
  ['Easy', 'easy', 'Easy', 'Difficulty'],
  ['Medium', 'medium', 'Medium', 'Difficulty'],
  ['Hard', 'hard', 'Hard', 'Difficulty'],
];

const board: Leaderboard = {
  benchmark: 'visualoverload',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV file, permitted for automated reading under Hugging Face robots.txt.',
  parts: Object.fromEntries(PARTS.map(([, key, name, group]) => [key, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const rawName = (r.Model ?? '').trim();
      const score = Number(r.Total);
      if (!rawName || !Number.isFinite(score)) continue;

      let model = rawName;
      let setting: string | undefined;
      const eff = rawName.match(/^(.+?)\s*\((low|medium|high|minimal)\)$/i);
      if (eff) {
        model = eff[1].trim();
        setting = eff[2].toLowerCase();
      }
      const special = (r['Special Inference'] ?? '').trim();
      if (special && special.toLowerCase() !== 'no') {
        setting = setting ? `${setting}, ${special}` : special;
      }

      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = v;
      }

      rows.push({
        model: guardSnapshot(model),
        setting,
        score,
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`VisualOverload row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
