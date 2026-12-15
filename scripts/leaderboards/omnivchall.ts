import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string, size: string): string {
  const s = cleanCell(raw.replace(/\([^)]*\)/g, '')).trim();
  if (!size || size === '-') return guardSnapshot(s);
  if (/^Qwen(2\.5|3)-VL-(Instruct|Thinking)$/i.test(s)) {
    const sz = size === '235B' ? '235B-A22B' : size;
    return s.replace(/-(Instruct|Thinking)$/i, '-' + sz + '-$1');
  }
  if (/^GLM-4\.[56]v/i.test(s) || /^Kimi-VL/i.test(s)) return s;
  if (/^InternVL3\.5$/i.test(s) && size === '30B') return 'InternVL3.5-30B-A3B';
  return s + '-' + size;
}

const board: Leaderboard = {
  benchmark: 'omnivchall',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/xing26h.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/xing26h/xing26h.pdf',
  terms: 'Table 4 from the OmniVCHall paper in ICML 2026 (PMLR v306).',
  headline: 'Average accuracy across real-world and AI-generated videos (converted to percent).',
  stats: {
    realAcc: { name: 'Real-World Video Accuracy', unit: '%' },
    genAcc: { name: 'AI-Generated Video Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Size\s+Real\s+Generated\s+Avg/, /advancements, a substantial/, 14000);
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 74).trimEnd();
      const m = left.match(/^\s*(.+?)\s+(-|\d+B)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/);
      if (!m) continue;
      const baseName = cleanCell(m[1].replace(/\([^)]*\)/g, ''));
      if (!baseName || isRefRow(baseName)) continue;
      rows.push({
        model: normalizeModel(m[1], m[2]),
        score: round(Number(m[5]) * 100, 1),
        metrics: {
          realAcc: round(Number(m[3]) * 100, 1),
          genAcc: round(Number(m[4]) * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
