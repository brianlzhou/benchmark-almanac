import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2610.31274';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL-235B-A22B Thinking': 'Qwen3-VL-235B-A22B-Thinking',
  'Gemini 3.1 Pro Preview': 'Gemini 3.1 Pro',
  'MiMo V2.5': 'MiMo-V2.5',
  'Step-3.7-Flash': 'Step 3.7 Flash',
  'MiniMax M3': 'MiniMax-M3',
  // Distinct model not in data/models.json; prevent resolver from stripping "Pro" into setting on gpt-5-6-luna.
  'GPT-5.6 Luna Pro': 'GPT-5.6-Luna-Pro-Model',
};

export default {
  benchmark: 'pointerbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PointerBench (arXiv:${ARXIV}) HTML Tables 14 and 15, licensed under CC BY 4.0.`,
  headline:
    'Average fine-grained GUI grounding success rate (%) across PointerBench-Sheets, PointerBench-Text, and PointerBench-Pro from Tables 14 and 15, with per-subset success rates in parts.',
  harnesses: 'system',
  parts: {
    sheets: { name: 'PointerBench-Sheets', group: 'Subset' },
    text: { name: 'PointerBench-Text', group: 'Subset' },
    pro: { name: 'PointerBench-Pro', group: 'Subset' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t14 = tables.find((t) => /Table 14:/i.test(t.caption) && /Full PointerBench/i.test(t.caption));
    const t15 = tables.find((t) => /Table 15:/i.test(t.caption) && /Specialist GUI grounding/i.test(t.caption));
    if (!t14) throw new Error('pointerbench: Table 14 not found');

    const rows: LeaderboardRow[] = [];

    for (const r of t14.rows.slice(1)) {
      const provider = (r[1] ?? '').trim();
      let raw = (r[2] ?? '').trim();
      if (!raw || /^baseline$/i.test(provider) || isRefRow(raw)) continue;

      const sheets = firstNum(r[3]);
      const text = firstNum(r[4]);
      const pro = firstNum(r[5]);
      const avg = firstNum(r[6]);
      if (avg === undefined) continue;

      let setting: string | undefined;
      if (/\(Custom Tools\)$/i.test(raw)) {
        raw = raw.replace(/\s*\(Custom Tools\)$/i, '').trim();
        setting = 'Custom Tools';
      }

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true });
      const metrics: Record<string, number> = {};
      if (sheets !== undefined) metrics.sheets = round(sheets, 1);
      if (text !== undefined) metrics.text = round(text, 1);
      if (pro !== undefined) metrics.pro = round(pro, 1);

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(avg, 1),
        metrics,
      });
    }

    if (t15) {
      for (const r of t15.rows.slice(1)) {
        const family = (r[1] ?? '').trim();
        const modCell = (r[2] ?? '').trim();
        if (!family || !modCell || isRefRow(modCell)) continue;

        const sheets = firstNum(r[3]);
        const text = firstNum(r[4]);
        const pro = firstNum(r[5]);
        const avg = firstNum(r[6]);
        if (avg === undefined) continue;

        const metrics: Record<string, number> = {};
        if (sheets !== undefined) metrics.sheets = round(sheets, 1);
        if (text !== undefined) metrics.text = round(text, 1);
        if (pro !== undefined) metrics.pro = round(pro, 1);

        // MVP and GUI-RC are inference-time scaling wrappers applied over base grounding checkpoints.
        if (family === 'MVP' || family === 'GUI-RC') {
          rows.push({
            model: guardSnapshot(modCell, { postAug2026: true }),
            harness: family,
            score: round(avg, 1),
            metrics,
          });
        } else {
          const combined = `${family}-${modCell}`;
          rows.push({
            model: guardSnapshot(combined, { postAug2026: true }),
            score: round(avg, 1),
            metrics,
          });
        }
      }
    }

    if (rows.length < 70) throw new Error(`pointerbench: expected >=70 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
