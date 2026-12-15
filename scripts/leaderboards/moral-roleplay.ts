import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.282.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2511.04962';

export default {
  benchmark: 'moral-roleplay',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from Moral RolePlay (ACL 2026 Findings, Table 6), licensed under CC BY 4.0.`,
  headline:
    'Villain RolePlay (Level 4 character fidelity, 0 to 5 scale) leaderboard scores from Table 6 of the Moral RolePlay paper (ACL 2026 Findings). Undated kimi-k2, gemini-2.5-pro, chatgpt-4o-latest, deepseek-R1, and deepseek-v3 checkpoints are guarded.',
  aliases: {
    'deepseek-v3.1': 'deepseek-v3-1',
    'claude-sonnet-4.5': 'claude-sonnet-4-5',
    'claude-opus-4.1': 'claude-opus-4-1',
    'hunyuan-turbos': 'hunyuan-turbos',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 6:\s*Villain RolePlay \(VRP\) leaderboard/i, /board in Table 6/i, 4000);
    const parsed = parsePdfRows(sec, {
      minNums: 4,
      maxNums: 4,
      skipRe: /^(?:Model|Villain|#)/i,
    });
    const HYBRID = new Set(['deepseek-v3.1', 'claude-sonnet-4.5', 'claude-opus-4.1']);
    const rows = parsed.map((r) => {
      const thinkM = r.label.match(/^(.+)-thinking$/i);
      const base = thinkM ? thinkM[1] : r.label;
      const setting = thinkM ? 'thinking' : HYBRID.has(base.toLowerCase()) ? 'non-thinking' : undefined;
      return {
        model: guardSnapshot(base),
        ...(setting ? { setting } : {}),
        score: r.nums[1],
      };
    });
    if (rows.length < 15) throw new Error(`moral-roleplay: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
