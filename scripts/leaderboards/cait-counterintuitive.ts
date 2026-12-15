import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(name: string, size: string): string {
  const s = cleanCell(name);
  if (!size || size === '-' || size === '–') return guardSnapshot(s);
  if (new RegExp('\\b' + size + '\\b', 'i').test(s)) return s;
  if (/^Qwen(2\.5|3)-VL-(Instruct|Thinking)$/i.test(s)) {
    return s.replace(/-(Instruct|Thinking)$/i, '-' + size + '-$1');
  }
  if (/^Gemma-3-it$/i.test(s)) return 'Gemma-3-' + size + '-it';
  if (/^GLM-4\.1V-Thinking$/i.test(s)) return 'GLM-4.1V-' + size + '-Thinking';
  if (/^LLaMA3\.2-Vision$/i.test(s)) return 'Llama-3.2-' + size + '-Vision';
  return s + '-' + size;
}

const board: Leaderboard = {
  benchmark: 'cait-counterintuitive',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.83/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.83.pdf',
  terms: 'Table 3 from the CAIT paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Counter-intuitive VQA accuracy (converted from 0 to 1 proportion to percent).',
  stats: {
    vqaF1: { name: 'Counter-intuitive VQA F1', unit: '%' },
    llmReEvalAcc: { name: 'LLM-re-Eval Accuracy', unit: '%' },
    llmReEvalF1: { name: 'LLM-re-Eval F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Counter-intuitive VQA\s+LLM-re-Eval/, /Table 3:/, 8000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}(–|-|\d+B)\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (!rawName || isRefRow(rawName)) continue;
      rows.push({
        model: normalizeModel(rawName, m[2]),
        score: round(Number(m[3]) * 100, 1),
        metrics: {
          vqaF1: round(Number(m[4]) * 100, 1),
          llmReEvalAcc: round(Number(m[6]) * 100, 1),
          llmReEvalF1: round(Number(m[7]) * 100, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
