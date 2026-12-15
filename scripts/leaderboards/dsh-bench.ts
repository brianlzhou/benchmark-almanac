import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.08090';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Nano-Banana': 'gemini-2-5-flash-image-preview-nano-banana',
  'FLUX.1 Kontext [dev]': 'flux-1-kontext-dev',
};

export default {
  benchmark: 'dsh-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from DSH-Bench (arXiv:2603.08090, Table 4), licensed under CC BY 4.0.',
  parts: {
    subject_preservation: { name: 'Subject Preservation', group: 'Dimensions', unit: 'score', better: 'higher' },
    prompt_following: { name: 'Prompt Following', group: 'Dimensions', unit: 'score', better: 'higher' },
    image_quality: { name: 'Image Quality', group: 'Dimensions', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall harmonic final score (S_h, 0 to 1 scale) on the DSH-Bench subject-driven text-to-image leaderboard from Table 4 of arXiv:2603.08090. Higher is better. Nano-Banana refers to Gemini 2.5 Flash Image per reference [18].',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 4\s*:\s*DSH-Bench leaderboard/i.test(t.caption) &&
        t.rows.some((r) => /Nano-Banana/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('dsh-bench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Method$/i.test(raw)) continue;
      // Columns: Method | T2I Model | Subject Preservation | Prompt Following | Image Quality | S_h
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [subj, prompt, imgQual, sh] = nums;
      const model = raw.replace(/^λ\s*-\s*/, 'Lambda-');
      rows.push({
        model,
        score: sh,
        metrics: {
          subject_preservation: subj,
          prompt_following: prompt,
          image_quality: imgQual,
        },
      });
    }
    if (rows.length !== 19) {
      throw new Error(`dsh-bench: expected 19 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
