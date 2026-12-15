import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';
import { flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const ARXIV = '2511.16221';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o mini': 'gpt-4o-mini-2024-07-18',
  'GPT-4o': 'GPT-4o',
  'GPT5 nano': 'GPT-5-nano',
  'GPT5 mini': 'GPT-5-mini',
  'Gemini 2.5-pro': 'Gemini 2.5 Pro (Mar 2025)',
  'Claude 3.5-haiku': 'claude-3-5-haiku-20241022',
  'Llama 3-8B': 'Llama-3-8B (variant unspecified)',
  'InternVL 3.5-8B': 'InternVL3.5-8B',
  'Qwen2 VL-7B': 'Qwen2-VL-7B-Instruct',
  'Qwen2.5 VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen3 8B': 'Qwen3-8B',
  'DeepSeek R1-8B': 'DeepSeek-R1-8B (variant unspecified)',
};

export default {
  benchmark: 'mida-deception',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MIDA (arXiv:${ARXIV}) HTML Tables 2 and E.1, arXiv.org perpetual non-exclusive license.`,
  headline: 'MIDA unweighted mean Macro-F1 (%) across MIDA-Ego4D and MIDA-YouTube deception assessment datasets from Table 2, with per-dataset Macro-F1 in parts and mean overall accuracy, binary accuracy, macro-precision, and macro-recall in stats.',
  parts: {
    ego4d: { name: 'MIDA-Ego4D Macro-F1', group: 'Dataset' },
    youtube: { name: 'MIDA-YouTube Macro-F1', group: 'Dataset' },
  },
  stats: {
    accuracy: { name: 'Mean Overall Accuracy', unit: '%', better: 'higher' },
    binaryAcc: { name: 'Mean Binary Accuracy', unit: '%', better: 'higher' },
    macroPrecision: { name: 'Mean Macro-Precision', unit: '%', better: 'higher' },
    macroRecall: { name: 'Mean Macro-Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    let t2: string[][] | undefined;
    for (const m of html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)) {
      const cap = m[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '';
      if (!/Table 2\b/i.test(cap) || !/MIDA-Ego4D/i.test(cap)) continue;
      const ts = flatPaperTables(m[1]).map(grid).filter((x) => x.length >= 15);
      if (ts.length) {
        t2 = ts[0];
        break;
      }
    }
    if (!t2) throw new Error('mida-deception: Table 2 not found');

    // Appendix A5 explicitly lists these models under separate open and closed headings.
    const access = new Map<string, boolean>();
    for (const label of ['Llama 3-8B', 'InternVL 3.5-8B', 'Qwen2 VL-7B', 'Qwen2.5 VL-7B', 'Qwen3 8B', 'DeepSeek R1-8B']) {
      access.set(label, true);
    }
    for (const label of ['GPT-4o', 'GPT-4o mini', 'GPT5 nano', 'GPT5 mini', 'Gemini 2.5-pro', 'Claude 3.5-haiku']) {
      access.set(label, false);
    }
    const header = t2[0] ?? [];
    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < header.length; c++) {
      const raw = (header[c] ?? '').replace(/\s+/g, ' ').trim();
      if (!raw) continue;
      const vals: Record<string, number> = {};
      for (const r of t2.slice(1)) {
        const ds = (r[0] ?? '').trim().toLowerCase();
        const met = (r[1] ?? '').trim().toLowerCase();
        const v = firstNum(r[c]);
        if (v === undefined || !ds || !met) continue;
        vals[`${ds}|${met}`] = round(v, 1);
      }
      const egoF1 = vals['ego4d|macro-f1'];
      const ytF1 = vals['youtube|macro-f1'];
      if (egoF1 === undefined || ytF1 === undefined) continue;
      const metrics: Record<string, number> = {
        ego4d: egoF1,
        youtube: ytF1,
      };
      const meanPair = (a: number | undefined, b: number | undefined) =>
        a !== undefined && b !== undefined ? round((a + b) / 2, 2) : undefined;
      const acc = meanPair(vals['ego4d|accuracy'], vals['youtube|accuracy']);
      const bin = meanPair(vals['ego4d|accuracy (binary)'], vals['youtube|accuracy (binary)']);
      const prec = meanPair(vals['ego4d|macro-precision'], vals['youtube|macro-precision']);
      const rec = meanPair(vals['ego4d|macro-recall'], vals['youtube|macro-recall']);
      if (acc !== undefined) metrics.accuracy = acc;
      if (bin !== undefined) metrics.binaryAcc = bin;
      if (prec !== undefined) metrics.macroPrecision = prec;
      if (rec !== undefined) metrics.macroRecall = rec;

      const mapped = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: mapped === 'GPT-4o' ? guardSnapshot(mapped) : mapped,
        ...(access.has(raw) ? { open: access.get(raw) } : {}),
        score: round((egoF1 + ytF1) / 2, 2),
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`mida-deception: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
