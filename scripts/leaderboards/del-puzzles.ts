import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2119.pdf';

function mapModel(raw: string): string {
  const s = raw.replace(/^ChatGPT\s+/i, '').trim();
  if (/^Qwen\s*3[- ]235b[- ]a22b[- ]thinking$/i.test(s)) return 'Qwen3-235B-A22B-Thinking (version unspecified)';
  if (/^Gemini\s*2\.5[- ]Pro$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'del-puzzles',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2119/',
  feed: FEED,
  terms: 'Table 3 from the DEL-Puzzles EMNLP 2026 paper (2026.emnlp-main.2119, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Macro-F1 (%) across all four benchmark quadrants in Table 3, scaled from 0 to 1, as Figure 4 exact accuracy is graphical only.',
  parts: {
    classicSym: { name: 'Classic Symmetric', group: 'Quadrant' },
    classicAsym: { name: 'Classic Asymmetric', group: 'Quadrant' },
    novelSym: { name: 'Novel Symmetric', group: 'Quadrant' },
    novelAsym: { name: 'Novel Asymmetric', group: 'Quadrant' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Classic Sym\.\s+Classic Asym\.\s+Novel Sym\.\s+Novel Asym\./, /Table 3:\s*Macro F1 scores/i, 4000);
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 4 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const [cs, ca, ns, na] = r.nums.map((v) => round(v * 100, 2));
      const score = round((cs + ca + ns + na) / 4, 2);
      rows.push({
        model: mapModel(r.label),
        score,
        metrics: { classicSym: cs, classicAsym: ca, novelSym: ns, novelAsym: na },
      });
    }
    if (rows.length !== 4) throw new Error(`del-puzzles: expected 4 rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
