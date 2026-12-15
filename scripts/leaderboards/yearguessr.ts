import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanLtxCell, fetchArxivHtml, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.21337';

function parseSpanTabular(figHtml: string): string[][] {
  const rows: { text: string; cs: number; rs: number }[][] = [];
  const trMatches = [...figHtml.matchAll(/<span\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/gi)];
  for (let i = 0; i < trMatches.length; i++) {
    const start = trMatches[i].index!;
    const end = i + 1 < trMatches.length ? trMatches[i + 1].index! : figHtml.length;
    const chunk = figHtml.slice(start, end);
    const tdMatches = [...chunk.matchAll(/<span\b[^>]*class="([^"]*\bltx_td\b[^"]*)"[^>]*>/gi)];
    const cells: { text: string; cs: number; rs: number }[] = [];
    for (let j = 0; j < tdMatches.length; j++) {
      const cStart = tdMatches[j].index! + tdMatches[j][0].length;
      const cEnd = j + 1 < tdMatches.length ? tdMatches[j + 1].index! : chunk.length;
      const cls = tdMatches[j][1] ?? '';
      const csM = cls.match(/ltx_colspan_(\d+)/);
      const rsM = cls.match(/ltx_rowspan_(\d+)/);
      cells.push({
        text: cleanLtxCell(chunk.slice(cStart, cEnd)),
        cs: csM ? Number(csM[1]) : 1,
        rs: rsM ? Number(rsM[1]) : 1,
      });
    }
    if (cells.length) rows.push(cells);
  }
  const grid: string[][] = [];
  for (let ri = 0; ri < rows.length; ri++) {
    if (!grid[ri]) grid[ri] = [];
    let ci = 0;
    for (const c of rows[ri]) {
      while (grid[ri][ci] !== undefined) ci++;
      for (let dr = 0; dr < c.rs; dr++) {
        if (!grid[ri + dr]) grid[ri + dr] = [];
        for (let dc = 0; dc < c.cs; dc++) {
          grid[ri + dr][ci + dc] = dr === 0 && dc === 0 ? c.text : dc === 0 ? c.text : '';
        }
      }
      ci += c.cs;
    }
  }
  return grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
}

const MODEL_MAP: Record<string, string> = {
  'GPT4o-mini': 'GPT-4o-mini',
  'Gemini1.5-pro': 'Gemini 1.5 Pro',
  'Gemini2.0-flash': 'Gemini 2.0 Flash',
  'Claude3-haiku': 'Claude 3 Haiku',
  'Grok2': 'Grok-2',
  'Gemma3-4B': 'Gemma 3 4B',
  'Gemma3-12B': 'Gemma 3 12B',
  'Gemma3-27B': 'Gemma 3 27B',
  'LLaVA15-7B': 'llava-v1.5-7b',
  'LLaVA15-13B': 'LLaVA-1.5-13B',
  'MiniCPM-V2-6B': 'MiniCPM-V 2.6',
  'Phi-4-MM-instruct': 'Phi-4-multimodal-instruct',
  'Qwen25VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen25VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen25VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'YearCLIP (ours)': 'YearCLIP',
};

export default {
  benchmark: 'yearguessr',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from YearGuessr (arXiv:${ARXIV}, CC BY 4.0) HTML Table 6.`,
  headline: 'YearGuessr Interval Accuracy within 5 years (IA <= 5 yrs, %) across 11,087 test building images from Table 6, with MAE (years), classification accuracy, and 20-, 50-, and 100-year interval accuracies in stats.',
  stats: {
    mae: { name: 'Mean Absolute Error (years)', unit: 'score', better: 'lower' },
    clsAcc: { name: 'Classification Accuracy', unit: '%', better: 'higher' },
    ia20: { name: 'Interval Accuracy <= 20 yrs', unit: '%', better: 'higher' },
    ia50: { name: 'Interval Accuracy <= 50 yrs', unit: '%', better: 'higher' },
    ia100: { name: 'Interval Accuracy <= 100 yrs', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)];
    const fig = figs.find((m) => {
      const capM = m[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      const cap = capM ? cleanLtxCell(capM[1]) : '';
      return /Table 6\b/i.test(cap) && /Basic metrics and Accuracy within intervals/i.test(cap);
    });
    if (!fig) throw new Error('yearguessr: Table 6 not found');
    const grid = parseSpanTabular(fig[1]);

    const rows: LeaderboardRow[] = [];
    for (const r of grid) {
      if (r.length < 7) continue;
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Method|MAE|CLS|≤)/i.test(raw)) continue;
      const mae = firstNum(r[1]), clsAcc = firstNum(r[2]), ia5 = firstNum(r[3]);
      const ia20 = firstNum(r[4]), ia50 = firstNum(r[5]), ia100 = firstNum(r[6]);
      if (ia5 === undefined || mae === undefined) continue;
      const metrics: Record<string, number> = { mae: round(mae, 2) };
      if (clsAcc !== undefined) metrics.clsAcc = round(clsAcc, 2);
      if (ia20 !== undefined) metrics.ia20 = round(ia20, 2);
      if (ia50 !== undefined) metrics.ia50 = round(ia50, 2);
      if (ia100 !== undefined) metrics.ia100 = round(ia100, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(ia5, 2),
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`yearguessr: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
