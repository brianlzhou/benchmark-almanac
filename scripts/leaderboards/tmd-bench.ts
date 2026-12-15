import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.01809';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function canonicalMethod(raw: string): string {
  const s = raw.replace(/\s*\(Ours\)\s*$/i, '').replace(/\s+/g, ' ').trim();
  if (/^Wan\s*2\.2\s*\+\s*Hunyuan-Foley$|^Wan\+Foley$/i.test(s)) return 'Wan 2.2 + Hunyuan-Foley';
  if (/^ACE-Step\s*\+\s*Wan\s*2\.5$|^Ace\+Wan$/i.test(s)) return 'ACE-Step + Wan 2.5';
  return s;
}

function parseAvgCol(rows: string[][], minNums: number, access?: Map<string, boolean>): Map<string, number> {
  const m = new Map<string, number>();
  let open: boolean | undefined;
  for (const r of rows) {
    const raw = (r[0] ?? '').trim();
    if (/^Open-Source Model\b/i.test(raw)) { open = true; continue; }
    if (/^Closed-Source Model\b/i.test(raw)) { open = false; continue; }
    if (/^Cascaded Method\b/i.test(raw)) { open = undefined; continue; }
    if (
      !raw ||
      /^(Method|Closed-Source|Cascaded|Open-Source|Low-Level|Sem\.|CLAP|Cons\.|VBCS)/i.test(raw) ||
      isRefRow(raw)
    ) {
      continue;
    }
    const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
    if (nums.length < minNums) continue;
    m.set(canonicalMethod(raw), nums[nums.length - 1]);
    if (access && open !== undefined) {
      const key = canonicalMethod(raw);
      if (access.has(key) && access.get(key) !== open) throw new Error('TMD-Bench access mismatch for ' + key);
      access.set(key, open);
    }
  }
  return m;
}

export default {
  benchmark: 'tmd-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from TMD-Bench / RhyJAM (arXiv:2605.01809, Tables 2 to 4), dedicated to the public domain under CC0 1.0.',
  parts: {
    music: { name: 'Music Evaluation Avg', group: 'Dimensions', unit: 'score', better: 'higher' },
    video: { name: 'Video Evaluation Avg', group: 'Dimensions', unit: 'score', better: 'higher' },
    alignment: { name: 'Audio-Visual Alignment Avg', group: 'Dimensions', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean overall score (0 to 1 scale) averaged across Music (Table 2), Video (Table 3), and Audio-Visual Rhythmic Alignment (Table 4) averages from TMD-Bench (arXiv:2605.01809). Higher is better.',
  aliases: {
    'Sora 2': 'sora-2',
    'Veo 3': 'veo-3',
    'Seedance 1.5 pro': 'seedance-v1-5-pro',
    'Wan 2.6': 'wan-2-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table 2\s*:\s*Music instruction-following/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\s*:\s*Video generation evaluation/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4\s*:\s*Audio.*rhythmic alignment/i.test(t.caption));
    if (!t2 || !t3 || !t4) throw new Error('tmd-bench: Tables 2/3/4 not found');

    const access = new Map<string, boolean>();
    const music = parseAvgCol(t2.rows, 15, access);
    const video = parseAvgCol(t3.rows, 8, access);
    const align = parseAvgCol(t4.rows, 5, access);

    const rows: LeaderboardRow[] = [];
    for (const [model, mVal] of music) {
      const vVal = video.get(model);
      const aVal = align.get(model);
      if (vVal === undefined || aVal === undefined) continue;
      rows.push({
        model,
        ...(access.has(model) ? { open: access.get(model) } : {}),
        score: round((mVal + vVal + aVal) / 3, 3),
        metrics: { music: mVal, video: vVal, alignment: aVal },
      });
    }
    if (rows.length !== 12) throw new Error(`tmd-bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
