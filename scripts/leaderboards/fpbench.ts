import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanLtxCell, fetchArxivHtml, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.18073';

function extractOuterTables(figHtml: string): string[] {
  const out: string[] = [];
  const re = /<\/?table\b[^>]*>/gi;
  let depth = 0, start = -1, m: RegExpExecArray | null;
  while ((m = re.exec(figHtml))) {
    if (!m[0].startsWith('</')) {
      if (depth === 0) start = m.index;
      depth++;
    } else {
      depth--;
      if (depth === 0 && start >= 0) {
        out.push(figHtml.slice(start, m.index + m[0].length));
        start = -1;
      }
    }
  }
  return out;
}

function parseOuterGrid(tblHtml: string): string[][] {
  const inner = tblHtml.replace(/^<table\b[^>]*>/i, '').replace(/<\/table>$/i, '');
  let flat = '';
  const re = /<\/?table\b[^>]*>/gi;
  let depth = 0, last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(inner))) {
    if (!m[0].startsWith('</')) {
      if (depth === 0) flat += inner.slice(last, m.index);
      depth++;
    } else {
      depth--;
      if (depth === 0) {
        flat += ` ${cleanLtxCell(inner.slice(last, m.index + m[0].length))} `;
        last = m.index + m[0].length;
      }
    }
  }
  flat += inner.slice(last);
  const grid: string[][] = [];
  const trs = [...flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  for (let ri = 0; ri < trs.length; ri++) {
    if (!grid[ri]) grid[ri] = [];
    let ci = 0;
    const cells = [...trs[ri][1].matchAll(/<t[hd]\b([^>]*)>([\s\S]*?)<\/t[hd]>/gi)];
    for (const c of cells) {
      while (grid[ri][ci] !== undefined) ci++;
      const attrs = c[1] ?? '';
      const csM = attrs.match(/\bcolspan\s*=\s*["']?(\d+)/i);
      const rsM = attrs.match(/\browspan\s*=\s*["']?(\d+)/i);
      const cs = Math.max(1, Math.min(20, csM ? Number(csM[1]) : 1));
      const rs = Math.max(1, Math.min(20, rsM ? Number(rsM[1]) : 1));
      const val = cleanLtxCell(c[2] ?? '');
      for (let dr = 0; dr < rs; dr++) {
        if (!grid[ri + dr]) grid[ri + dr] = [];
        for (let dc = 0; dc < cs; dc++) {
          grid[ri + dr][ci + dc] = dr === 0 && dc === 0 ? val : dc === 0 ? val : '';
        }
      }
      ci += cs;
    }
  }
  return grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
}

function parsePair(cell: string | undefined): [number, number] | undefined {
  if (!cell || !cell.includes('/')) return undefined;
  const [a, b] = cell.split('/');
  const n1 = firstNum(a), n2 = firstNum(b);
  if (n1 === undefined || n2 === undefined) return undefined;
  return [round(n1, 2), round(n2, 2)];
}

const PART_KEYS = ['pattern', 'minutiae', 'orientation', 'verification', 'sensor', 'realSynthetic', 'aceV', 'toolsRetrieval'] as const;

const MODEL_MAP: Record<string, string> = {
  'LLaVA-OneVision-0.5b-OV': 'LLaVA-OneVision-0.5B',
  'Qwen3-VL-2b-Instruct': 'Qwen3-VL-2B-Instruct',
  'Gemma3-4b': 'Gemma 3 4B',
  'LLaVA-v1.5-7b': 'llava-v1.5-7b',
  'LLaVA-OneVision-7b-OV': 'LLaVA-OneVision-7B',
  'LLaVA-OneVision-7b-SI': 'LLaVA-OneVision-7B-SI',
  'DeepSeek-VL-7b': 'DeepSeek-VL-7B',
  'Qwen3-VL-8b-Instruct': 'Qwen3-VL-8B-Instruct',
  'InternVL3-8b': 'InternVL3-8B',
  'Gemma3-12b': 'Gemma 3 12B',
  'LLaVA-v1.5-13b': 'LLaVA-1.5-13B',
  'Qwen3-VL-32b-Instruct': 'Qwen3-VL-32B-Instruct',
  'InternVL3-38b': 'InternVL3-38B',
};

export default {
  benchmark: 'fpbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FPBench (arXiv:${ARXIV}, CC BY-NC-SA 4.0) HTML Table 2.`,
  headline: 'FPBench overall accuracy (%) across all 5,000 fingerprint analysis questions under zero-shot and chain-of-thought prompting from Table 2.',
  parts: {
    pattern: 'Pattern',
    minutiae: 'Minutiae',
    orientation: 'Orientation',
    verification: 'Verification',
    sensor: 'Sensor',
    realSynthetic: 'Real/Synthetic',
    aceV: 'ACE-V Analysis',
    toolsRetrieval: 'Tools Retrieval',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)];
    const fig = figs.find((m) => {
      const capM = m[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      const cap = capM ? cleanLtxCell(capM[1]) : '';
      return /Table 2\b/i.test(cap) && /zero-shot\s*\/\s*CoT/i.test(cap);
    });
    if (!fig) throw new Error('fpbench: Table 2 not found');
    const tbl = extractOuterTables(fig[1])[0];
    if (!tbl) throw new Error('fpbench: Table 2 outer table missing');
    const grid = parseOuterGrid(tbl);

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of grid.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/^Open source MLLMs \(/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Proprietary MLLMs$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (!raw || isRefRow(raw) || /^(?:Random Choice|Frequent Choice|SOTA Models|Open source|Proprietary|AVERAGE)/i.test(raw)) continue;
      const ov = parsePair(r[1]);
      if (!ov) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const zsMetrics: Record<string, number> = {};
      const cotMetrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const p = parsePair(r[2 + i]);
        if (p) {
          zsMetrics[PART_KEYS[i]] = p[0];
          cotMetrics[PART_KEYS[i]] = p[1];
        }
      }
      rows.push({ model, setting: 'zero-shot', ...(open !== undefined ? { open } : {}), score: ov[0], metrics: zsMetrics });
      rows.push({ model, setting: 'CoT', ...(open !== undefined ? { open } : {}), score: ov[1], metrics: cotMetrics });
    }
    if (rows.length !== 40) throw new Error(`fpbench: expected 40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
