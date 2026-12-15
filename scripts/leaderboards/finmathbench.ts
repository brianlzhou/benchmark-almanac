import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(name: string, size: string): string {
  const s = cleanCell(name);
  if (!size) return guardSnapshot(s);
  if (/^Phi-4$/i.test(s) || /^DeepSeek-(V3|R1)$/i.test(s)) return guardSnapshot(s);
  if (/^Qwen3$/i.test(s) && size === '235B') return 'Qwen3-235B-A22B';
  if (/^Qwen3$/i.test(s) && size === '30B') return 'Qwen3-30B-A3B';
  return s + '-' + size;
}

const board: Leaderboard = {
  benchmark: 'finmathbench',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/40358',
  feed: 'https://ojs.aaai.org/index.php/AAAI/article/download/40358/44319',
  terms: 'Table 4 from the FinMathBench paper in AAAI 2026.',
  headline: 'Average accuracy under Chain-of-Thought (CoT) prompting, the ranking metric in Table 4.',
  stats: {
    potAvg: { name: 'Average PoT Accuracy', unit: '%' },
    f1Cot: { name: '1-Formula CoT', unit: '%' },
    f2Cot: { name: '2-Formula CoT', unit: '%' },
    f3Cot: { name: '3-Formula CoT', unit: '%' },
    f4Cot: { name: '4-Formula CoT', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /1-Formula\s+2-Formula\s+3-Formula\s+4-Formula\s+Avg\./, /Table 4:/, 12000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(?:(\d+B)\s+(?:(?:MoE|Math|Code|Fin\.)\s+)?)?(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (!rawName || isRefRow(rawName)) continue;
      rows.push({
        model: normalizeModel(rawName, m[2] || ''),
        score: Number(m[12]),
        metrics: {
          potAvg: Number(m[11]),
          f1Cot: Number(m[4]),
          f2Cot: Number(m[6]),
          f3Cot: Number(m[8]),
          f4Cot: Number(m[10]),
        },
      });
    }
    return rows;
  },
};

export default board;
