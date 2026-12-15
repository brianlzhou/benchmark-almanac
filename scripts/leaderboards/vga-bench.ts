import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.10127';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  Sora2: 'sora-2',
  Mochi: 'mochi-v1',
  LTXVideo: 'ltx-video',
};

function cleanModel(raw: string): string {
  const s = raw.replace(/\s*\[\d+\]\s*/g, '').trim();
  if (/^Wan2\.1$/i.test(s)) return 'Wan2.1 (size unspecified)';
  if (/^Hunyuan$/i.test(s)) return 'HunyuanVideo';
  return s;
}

export default {
  benchmark: 'vga-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from VGA-Bench (arXiv:2604.10127, Table 5), licensed under CC BY 4.0.',
  headline:
    'Plain mean of the three normalized dimension scores (Aesthetic Score, Tag Classification, and Generation Level) in Table 5.',
  parts: {
    aes_score: { name: 'Aesthetic Score', group: 'Dimension' },
    tag_cla: { name: 'Tag Classification', group: 'Dimension' },
    gen_level: { name: 'Generation Level', group: 'Dimension' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 5:/i.test(t.caption) &&
        t.rows.some((r) => /Sora2/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('vga-bench: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 3) continue;
      const [aesScore, tagCla, genLevel] = nums;
      const mean = round((aesScore + tagCla + genLevel) / 3, 3);
      rows.push({
        model: cleanModel(raw),
        score: mean,
        metrics: {
          aes_score: aesScore,
          tag_cla: tagCla,
          gen_level: genLevel,
        },
      });
    }
    if (rows.length !== 12) throw new Error(`vga-bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
