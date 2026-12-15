import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.13394';

// Table 12 lists exact API endpoints:
// GPT-4o -> gpt-4o-2024-08-06, Gemini 2.5 Flash -> gemini-2.5-flash-preview-05-20,
// GPT-4.1 nano -> gpt-4.1-nano-2025-04-14, o4-mini -> o4-mini-2025-04-16,
// Doubao1.5VL -> doubao-1-5-vision-pro-32k-250115, Doubao1.5VL-thinking -> doubao-1-5-thinking-vision-pro-250428.
// Gemini 2.0 Flash is undated ("gemini-2.0-flash") and GPT-4o-mini lists non-existent "gpt-4o-mini-2025-06-10"; both stay guarded.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-2024-08-06',
  'Gemini 2.5 Flash': 'gemini-2.5-flash-preview-05-20',
  'GPT-4.1 nano': 'gpt-4.1-nano-2025-04-14',
  'o4-mini': 'o4-mini-2025-04-16',
  'Doubao1.5VL': 'Doubao-1.5-Vision-Pro',
  'Doubao1.5VL-thinking': 'Doubao-1.5-Thinking-Vision-Pro',
  'Llama3V-11B': 'Llama-3.2-11B-Vision-Instruct',
  'Kimi-VL-A3B': 'Kimi-VL-A3B-Instruct',
  'Kimi-VL-Thinking': 'Kimi-VL-A3B-Thinking',
  'Qwen2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
};

function parseScoreCi(cell: string | undefined): { val?: number; low?: number; high?: number } {
  if (!cell) return {};
  const m = cell.match(/(\d+(?:\.\d+)?)%\s*\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]/);
  if (m) {
    return { val: Number(m[1]), low: Number(m[2]), high: Number(m[3]) };
  }
  const v = firstNum(cell);
  return v !== undefined ? { val: v } : {};
}

export default {
  benchmark: 'spatial-dise',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Spatial-DISE (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'Overall accuracy (%) with 95% confidence intervals across 559 verifiable spatial VQA items on Spatial-DISE from Table 2, with the four cognitive quadrants (Extrinsic-Dynamic, Extrinsic-Static, Intrinsic-Dynamic, Intrinsic-Static) in parts.',
  aliases: {
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
  },
  parts: {
    extrinsicDynamic: { name: 'Extrinsic-Dynamic (E-D)', group: 'DISE Quadrant' },
    extrinsicStatic: { name: 'Extrinsic-Static (E-S)', group: 'DISE Quadrant' },
    intrinsicDynamic: { name: 'Intrinsic-Dynamic (I-D)', group: 'DISE Quadrant' },
    intrinsicStatic: { name: 'Intrinsic-Static (I-S)', group: 'DISE Quadrant' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find((x) => /Table 2:/i.test(x.caption) && /Spatial-DISE/i.test(x.caption));
    if (!t) throw new Error('spatial-dise: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw0 = (r[0] ?? '').trim();
      if (!raw0 || raw0 === '|' || /^\|?\s*$/.test(raw0)) continue;
      const cleaned = raw0.replace(/^\|--\s*/, '').trim();
      if (!cleaned || isRefRow(cleaned)) continue;
      if (/^(?:Proprietary|Open-source|Human Level|Random Guessing)/i.test(cleaned)) continue;

      const acc = parseScoreCi(r[2]);
      if (acc.val === undefined) continue;

      let modelRaw = cleaned;
      let setting: string | undefined;
      if (/^Gemini 2\.5 Flash w\/o thinking$/i.test(cleaned)) {
        modelRaw = 'Gemini 2.5 Flash';
        setting = 'no thinking';
      }

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['extrinsicDynamic', 3],
        ['extrinsicStatic', 4],
        ['intrinsicDynamic', 5],
        ['intrinsicStatic', 6],
      ];
      for (const [k, idx] of cols) {
        const v = parseScoreCi(r[idx]).val;
        if (v !== undefined) metrics[k] = round(v, 1);
      }

      const row: LeaderboardRow = {
        model: guardSnapshot(MODEL_MAP[modelRaw] ?? modelRaw),
        ...(setting ? { setting } : {}),
        score: round(acc.val, 1),
        metrics,
      };
      if (acc.low !== undefined && acc.high !== undefined && acc.low <= acc.val && acc.val <= acc.high) {
        row.low = round(acc.low, 1);
        row.high = round(acc.high, 1);
      }
      rows.push(row);
    }
    if (rows.length < 30) throw new Error(`spatial-dise: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
