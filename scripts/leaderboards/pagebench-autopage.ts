import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.19600';

function parseFlatFigureTable(html: string, capRe: RegExp): string[][] | null {
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    if (!capRe.test(caption)) continue;
    const outerStart = fg.indexOf('<table');
    const outerEnd = fg.lastIndexOf('</table>');
    if (outerStart < 0 || outerEnd < 0) continue;
    const outer = fg.slice(outerStart, outerEnd + 8);
    const headEnd = outer.indexOf('>') + 1;
    // Flatten nested LaTeXML cell tables before extracting outer rows
    const inner = outer
      .slice(headEnd, -8)
      .replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (m) => cleanLtxCell(m));
    const rows: string[][] = [];
    for (const tr of inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
        cleanLtxCell(c[1]),
      );
      if (cells.some(Boolean)) rows.push(cells);
    }
    return rows;
  }
  return null;
}

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const ENTRY_MAP: Record<string, { model: string; harness?: string }> = {
  gptoss120b: { model: 'gpt-oss-120b' },
  llama3170b: { model: 'Llama-3.1-70B-Instruct' },
  grok4fast: { model: 'Grok-4-Fast' },
  glm45air: { model: 'GLM-4.5-Air' },
  qwen3235ba22b: { model: 'Qwen3-235B-A22B (variant unspecified)' },
  autopageqwen: { model: 'Qwen3-235B-A22B (variant unspecified)', harness: 'AutoPage' },
  gpt4omini: { model: 'GPT-4o-mini' },
  autopagegpt4omini: { model: 'GPT-4o-mini', harness: 'AutoPage' },
  gemini25flash: { model: 'Gemini-2.5-Flash' },
  autogengemini25flash: { model: 'Gemini-2.5-Flash', harness: 'AutoGen' },
  autopagegemini25flash: { model: 'Gemini-2.5-Flash', harness: 'AutoPage' },
  gpt5mini: { model: 'GPT-5-mini' },
  autopagegpt5mini: { model: 'GPT-5-mini', harness: 'AutoPage' },
};

export default {
  benchmark: 'pagebench-autopage',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PageBench / AutoPage (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 6.`,
  headline:
    'Unweighted mean of the four five-point quality scores (Readability, Visual Content Accuracy, Layout and Cohesion, and Aesthetic Score, 1 to 5 scale) on PageBench from Table 1, with all four dimensions in parts and Semantic Fidelity, Compression-Aware Information Accuracy, Raw QA Accuracy (Table 6), and Compression Rate in stats.',
  parts: {
    readability: { name: 'Readability', group: 'Content Quality' },
    visualContentAccuracy: { name: 'Visual Content Accuracy', group: 'Visual Quality' },
    layoutCohesion: { name: 'Layout and Cohesion', group: 'Visual Quality' },
    aestheticScore: { name: 'Aesthetic Score', group: 'Visual Quality' },
  },
  stats: {
    semanticFidelity: { name: 'Semantic Fidelity', unit: 'score', better: 'higher' },
    compAwareInfoAcc: { name: 'Compression-Aware Info Accuracy', unit: 'score', better: 'higher' },
    rawAcc: { name: 'Raw QA Accuracy', unit: '%', better: 'higher' },
    compressionRate: { name: 'Compression Rate', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t1 = parseFlatFigureTable(html, /Table 1\b.*PageBench/i);
    const t6 = parseFlatFigureTable(html, /Table 6\b.*Performance Comparison/i);
    if (!t1) throw new Error('pagebench-autopage: Table 1 not found');

    const t6Map = new Map<string, { rawAcc?: number; compression?: number }>();
    if (t6) {
      for (const r of t6.slice(3)) {
        const raw = (r[0] ?? '').trim();
        if (!raw) continue;
        // Columns after Method, System Type, Open-Source (3 cols): 6 detail/understanding + Overall(9) + Compression(10)
        const rawOverall = firstNum(r[9]);
        const comp = firstNum(r[10]);
        t6Map.set(normKey(raw), { rawAcc: rawOverall, compression: comp });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const mapped = ENTRY_MAP[normKey(raw)];
      if (!mapped) continue;

      const readability = firstNum(r[3]);
      const semFid = firstNum(r[4]);
      const compAcc = firstNum(r[5]);
      const visAcc = firstNum(r[6]);
      const layout = firstNum(r[7]);
      const aesthetic = firstNum(r[8]);

      if (
        readability === undefined ||
        visAcc === undefined ||
        layout === undefined ||
        aesthetic === undefined
      ) {
        continue;
      }

      const metrics: Record<string, number> = {
        readability: round(readability, 2),
        visualContentAccuracy: round(visAcc, 2),
        layoutCohesion: round(layout, 2),
        aestheticScore: round(aesthetic, 2),
      };
      if (semFid !== undefined) metrics.semanticFidelity = round(semFid, 3);
      if (compAcc !== undefined) metrics.compAwareInfoAcc = round(compAcc, 3);

      const extra = t6Map.get(normKey(raw));
      if (extra?.rawAcc !== undefined) metrics.rawAcc = round(extra.rawAcc * 100, 2);
      if (extra?.compression !== undefined) metrics.compressionRate = round(extra.compression, 3);

      const row: LeaderboardRow = {
        model: guardSnapshot(mapped.model),
        score: round((readability + visAcc + layout + aesthetic) / 4, 2),
        metrics,
      };
      if (mapped.harness) row.harness = mapped.harness;
      rows.push(row);
    }

    if (rows.length < 12) throw new Error(`pagebench-autopage: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
