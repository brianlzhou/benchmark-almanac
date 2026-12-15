import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parsePm(cell: string | undefined): { val?: number; se?: number } {
  if (!cell) return {};
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)/);
  if (m) return { val: Number(m[1]), se: Number(m[2]) };
  return { val: firstNum(cell) };
}

function mapMathNetModel(raw: string): string {
  const s = raw.trim().replace(/-preview$/i, '');
  if (/^Llama-4-Maverick-17B/i.test(s)) return 'Llama-4-Maverick-17B-128E-Instruct-FP8';
  if (/^ministral-3B$/i.test(s)) return 'Ministral 3B';
  if (/^claude-opus-4[.-]6$/i.test(s)) return 'Claude Opus 4.6';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'mathnet',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.18584',
  feed: 'https://arxiv.org/html/2604.18584',
  terms: 'Tables 3 and 8 from the MathNet paper (arXiv:2604.18584, CC BY 4.0).',
  headline: 'Overall accuracy (%) on MathNet-Solve-Test Olympiad math problems across Algebra, Number Theory, Geometry, and Discrete Mathematics.',
  parts: {
    algebra: 'Algebra',
    numberTheory: 'Number Theory',
    geometry: 'Geometry',
    discreteMath: 'Discrete Mathematics',
  },
  stats: {
    stderr: { name: 'Standard error', unit: '%', better: 'lower' },
    textOnly: { name: 'Text-only subset', unit: '%', better: 'higher' },
    textImages: { name: 'Text+Images subset', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.18584');
    const tables = parseLtxTables(html);
    const t3 = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Problem Solving on MathNet-Solve-Test/i.test(x.caption));
    const t8 = tables.find((x) => /Table\s+8\b/i.test(x.caption) && /Modality-specific performance/i.test(x.caption));
    if (!t3) throw new Error('MathNet Table 3 not found');

    const modMap = new Map<string, { textOnly?: number; textImages?: number }>();
    if (t8) {
      for (const r of t8.rows.slice(2)) {
        const name = r[0]?.trim() ?? '';
        if (!name || isRefRow(name)) continue;
        const k = mapMathNetModel(name).toLowerCase();
        modMap.set(k, { textOnly: parsePm(r[2]).val, textImages: parsePm(r[3]).val });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:LLMs|LMMs)\b/i.test(name) || isRefRow(name)) continue;
      const algebra = parsePm(r[1]).val;
      const numberTheory = parsePm(r[2]).val;
      const geometry = parsePm(r[3]).val;
      const discreteMath = parsePm(r[4]).val;
      const micro = parsePm(r[6]);
      if (micro.val === undefined) continue;
      const model = mapMathNetModel(name);
      const mod = modMap.get(model.toLowerCase());
      rows.push({
        model,
        score: micro.val,
        metrics: {
          ...(algebra !== undefined ? { algebra } : {}),
          ...(numberTheory !== undefined ? { numberTheory } : {}),
          ...(geometry !== undefined ? { geometry } : {}),
          ...(discreteMath !== undefined ? { discreteMath } : {}),
          ...(micro.se !== undefined ? { stderr: micro.se } : {}),
          ...(mod?.textOnly !== undefined ? { textOnly: mod.textOnly } : {}),
          ...(mod?.textImages !== undefined ? { textImages: mod.textImages } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
