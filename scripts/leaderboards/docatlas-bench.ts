import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.12623';

// Table 3 lists "Qwen3-VL (3B)" and "Qwen2.5-VL (2B)" (swapped/non-standard parameter counts),
// so both are kept explicit in others rather than force-matched to catalog checkpoints.
function normalizeModel(raw: string, params: string): string {
  const m = raw.trim();
  const p = params.trim();
  if (/^GPT4o$/i.test(m)) return guardSnapshot('GPT-4o');
  if (/^Qwen3-VL$/i.test(m)) return `Qwen3-VL (${p || '3B'}, unspecified)`;
  if (/^Qwen2\.5-VL$/i.test(m)) return `Qwen2.5-VL (${p || '2B'}, unspecified)`;
  if (/^InternVL3\.5$/i.test(m) && p && p !== '-') return `InternVL3.5-${p}`;
  if (/^DocAtlas-Deepseek\s*\(Ours\)$/i.test(m)) return 'DocAtlas-DeepSeek';
  return guardSnapshot(m);
}

export default {
  benchmark: 'docatlas-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DocAtlas-Bench (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY-NC-SA 4.0.`,
  headline: 'Overall multilingual OCR accuracy (%) averaging text accuracy and table TEDS from Table 3 (higher is better despite the header arrow typo), with Table TEDS in parts and text, formula, and reading-order edit distances in stats.',
  aliases: {
    'Gemini-2.0-Pro': 'gemini-2-0-pro',
    DeepseekOCR: 'deepseek-ocr',
  },
  parts: {
    tableTeds: { name: 'Table Structure (TEDS)', unit: '%', better: 'higher' },
  },
  stats: {
    textEdit: { name: 'Text Edit Distance', unit: 'score', better: 'lower' },
    formulaEdit: { name: 'Formula Edit Distance', unit: 'score', better: 'lower' },
    readOrderEdit: { name: 'Reading Order Edit Distance', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /multilingual benchmark/i.test(x.caption),
    );
    if (!t) throw new Error('docatlas-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[7]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const textE = firstNum(r[3]);
      const tableT = firstNum(r[4]);
      const formE = firstNum(r[5]);
      const roE = firstNum(r[6]);
      if (tableT !== undefined) metrics.tableTeds = round(tableT, 2);
      if (textE !== undefined) metrics.textEdit = round(textE, 3);
      if (formE !== undefined) metrics.formulaEdit = round(formE, 3);
      if (roE !== undefined) metrics.readOrderEdit = round(roE, 3);

      rows.push({
        model: normalizeModel(raw, r[2] ?? ''),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 15) throw new Error(`docatlas-bench: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
