import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.02956';

function allNums(raw: string | undefined): number[] {
  if (!raw) return [];
  return [...raw.replace(/,/g, '').matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}

function normalizeModel(raw: string, size: string): string {
  const m = raw.trim();
  const s = size.trim();
  if (/^Gemini\s*3$/i.test(m)) return 'Gemini 3 (variant unspecified)';
  if (/^Qwen2\.5-VL$/i.test(m) && s && s !== '-') return `Qwen2.5-VL-${s}`;
  if (/^Qwen3-VL$/i.test(m) && s && s !== '-') return guardSnapshot(`Qwen3-VL-${s}`);
  return guardSnapshot(m);
}

export default {
  benchmark: 'more-doc-parsing',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MoRe-Doc-Parsing (arXiv:${ARXIV}) HTML Tables 4 and 5 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Task-wise overall document parsing score (%) across 149 languages from Table 4, with six element accuracies and six script-family scores from Table 5 in parts.',
  aliases: {
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    DeepSeekOCR: 'deepseek-ocr',
  },
  parts: {
    text: { name: 'Text Recognition', group: 'Element' },
    formula: { name: 'Formula Recognition', group: 'Element' },
    table: { name: 'Table Recognition', group: 'Element' },
    code: { name: 'Code Recognition', group: 'Element' },
    catalog: { name: 'Catalog Parsing', group: 'Element' },
    readOrder: { name: 'Reading Order', group: 'Element' },
    latin: { name: 'Latin Script', group: 'Script' },
    cyrillic: { name: 'Cyrillic Script', group: 'Script' },
    sanskrit: { name: 'Sanskrit Script', group: 'Script' },
    arabic: { name: 'Arabic Script', group: 'Script' },
    chinese: { name: 'Chinese Script', group: 'Script' },
    otherScript: { name: 'Other Scripts', group: 'Script' },
  },
  stats: {
    pageOverall: { name: 'Page-Wise Overall Average', unit: '%', better: 'higher' },
    scriptOverall: { name: 'Six-Script Overall Average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /149 languages/i.test(x.caption),
    );
    if (!t4) throw new Error('more-doc-parsing: Table 4 not found');

    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /six major scripts/i.test(x.caption),
    );
    const scriptMap = new Map<string, Record<string, number>>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || /^Note:/i.test(raw) || /^Oth\.:/i.test(raw) || isRefRow(raw)) continue;
        const ov = firstNum(r[1]);
        if (ov === undefined) continue;
        const key = guardSnapshot(raw).toLowerCase();
        const entry: Record<string, number> = { scriptOverall: round(ov, 2) };
        const sCols: [string, number][] = [
          ['latin', 2], ['cyrillic', 3], ['sanskrit', 4],
          ['arabic', 5], ['chinese', 6], ['otherScript', 7],
        ];
        for (const [k, idx] of sCols) {
          const v = firstNum(r[idx]);
          if (v !== undefined) entry[k] = round(v, 2);
        }
        scriptMap.set(key, entry);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const ovNums = allNums(r[2]);
      if (ovNums.length === 0) continue;

      const model = normalizeModel(raw, r[1] ?? '');
      const metrics: Record<string, number> = {};
      if (ovNums.length >= 2) metrics.pageOverall = round(ovNums[1], 2);

      const cols: [string, number][] = [
        ['text', 3], ['formula', 4], ['table', 5],
        ['code', 6], ['catalog', 7], ['readOrder', 8],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      const scriptEntry = scriptMap.get(model.toLowerCase());
      if (scriptEntry) Object.assign(metrics, scriptEntry);

      rows.push({
        model,
        score: round(ovNums[0], 2),
        metrics,
      });
    }

    if (rows.length < 8) throw new Error(`more-doc-parsing: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
