import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw)
    .replace(/^DeepSeek-Inst$/i, 'DeepSeek-Coder-V2-Lite-Instruct')
    .replace(/^GPT-3\.5$/i, 'GPT-3.5-Turbo-1106')
    .replace(/-Ins\.$/i, '-Instruct')
    .replace(/-ins\.$/i, '-instruct');
  return guardSnapshot(s);
}

const round2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'pragworld',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/40618',
  feed: 'https://ojs.aaai.org/index.php/AAAI/article/download/40618/44579',
  terms: 'Table 1 from the PragWorld paper in AAAI 2026.',
  headline: 'Mean Robust Accuracy (%) averaged across the PragWorld Manual and Synthetic splits (Table 1), with per-split scores in parts.',
  parts: {
    manual: { name: 'Manual Split Robust Accuracy', unit: '%' },
    synthetic: { name: 'Synthetic Split Robust Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /#Params\s+Context\s+Robust Acc/, /Table 1:\s*Model performance/, 8000);
    const byModel = new Map<string, { manual?: number; synthetic?: number }>();
    let split: 'manual' | 'synthetic' = 'manual';
    for (const line of sec.split(/\r?\n/)) {
      if (/\(synthetic\)/i.test(line)) {
        split = 'synthetic';
        continue;
      }
      const m = line.match(
        /^\s*(.+?)\s+(?:-|[\d.]+[BM](?:\s*\([^)]*\))?)\s+\d+k\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const model = normalizeModel(name);
      if (!byModel.has(model)) byModel.set(model, {});
      byModel.get(model)![split] = Number(m[2]);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, s] of byModel) {
      if (s.manual === undefined || s.synthetic === undefined) continue;
      rows.push({
        model,
        score: round2((s.manual + s.synthetic) / 2),
        metrics: { manual: s.manual, synthetic: s.synthetic },
      });
    }
    return rows;
  },
};

export default board;
