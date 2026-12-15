import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1637.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.22411';

export default {
  benchmark: 'needlechain',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from NeedleChain (ACL 2026 Findings, Table 1), licensed under CC BY 4.0.`,
  parts: {
    forward: { name: 'Forward Chain', unit: '%', better: 'higher' },
    backward: { name: 'Backward Chain', unit: '%', better: 'higher' },
    mixed: { name: 'Mixed Chain', unit: '%', better: 'higher' },
    needlestack: { name: 'NeedleStack (NIAH)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean accuracy (%) across all three NeedleChain reasoning-order variants (Forward, Backward, Mixed) averaged over all six chain lengths (k = 5, 10, 20, 50, 100, 200) from Table 1 of the NeedleChain paper (ACL 2026 Findings), alongside parallel NeedleStack accuracy. Appendix A specifies Qwen/Qwen2.5-32B-Instruct, Qwen/Qwen3-32B, Tongyi-Zhiwen/QwenLong-L1-32B, meta-llama/Llama-3.3-70B-Instruct, and gpt-4o-2024-08-06.',
  aliases: {
    'Qwen3-32B': 'qwen3-32b',
    'Qwen2.5-32B': 'qwen2-5-32b',
    'Llama3.3-70B': 'llama-3-3-70b-instruct',
    'GPT-4o': 'gpt-4o-aug-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /k=5 \(Token Length:/i, /Table 1:\s*Performance of several LLMs on NeedleChain/i, 4000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12, skipRe: /^(?:Model|NS|k=)/i });
    const byModel = new Map<string, { ns: number[]; f: number[]; b: number[]; m: number[] }>();
    for (const r of parsed) {
      const e = byModel.get(r.label) ?? { ns: [], f: [], b: [], m: [] };
      for (let g = 0; g < 3; g++) {
        e.ns.push(r.nums[g * 4]);
        e.f.push(r.nums[g * 4 + 1]);
        e.b.push(r.nums[g * 4 + 2]);
        e.m.push(r.nums[g * 4 + 3]);
      }
      byModel.set(r.label, e);
    }
    const mean = (a: number[]) => round(a.reduce((x, y) => x + y, 0) / a.length, 2);
    const rows = [...byModel.entries()]
      .filter(([, v]) => v.f.length === 6)
      .map(([model, v]) => {
        const forward = mean(v.f);
        const backward = mean(v.b);
        const mixed = mean(v.m);
        return {
          model,
          score: round((forward + backward + mixed) / 3, 2),
          metrics: {
            forward,
            backward,
            mixed,
            needlestack: mean(v.ns),
          },
        };
      });
    if (rows.length < 5) throw new Error(`needlechain: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
