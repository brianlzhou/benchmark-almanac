import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function parsePm(cell: string | undefined): { val?: number; ci?: number } {
  if (!cell) return {};
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)/);
  if (m) return { val: Number(m[1]), ci: Number(m[2]) };
  return { val: firstNum(cell) };
}

function mapDPrivModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^GPT-5\.5-High$/i.test(s)) return { model: 'GPT-5.5', setting: 'high' };
  if (/^GPT-5\.4-High$/i.test(s)) return { model: 'GPT-5.4', setting: 'high' };
  if (/^GPT-5-High$/i.test(s)) return { model: 'GPT-5', setting: 'high' };
  if (/^GPT-5-Minimal$/i.test(s)) return { model: 'GPT-5', setting: 'minimal' };
  if (/^Gemini-2\.5-Flash$/i.test(s)) return { model: 'Gemini 2.5 Flash (Jun 2025)' };
  if (/^Gemini-3-Pro$/i.test(s)) return { model: 'Gemini 3 Pro' };
  if (/^Gemini-3\.1-Pro$/i.test(s)) return { model: 'Gemini 3.1 Pro' };
  if (/^DeepSeek-R1$/i.test(s)) return { model: 'DeepSeek-R1' };
  if (/^DeepSeek-V3\.1-chat$/i.test(s)) return { model: 'DeepSeek-V3.1', setting: 'non-thinking' };
  if (/^Qwen3-30-Instruct$/i.test(s)) return { model: 'Qwen3-30B-A3B-Instruct-2507' };
  if (/^Qwen3-30-Think$/i.test(s)) return { model: 'Qwen3-30B-A3B-Thinking-2507' };
  if (/^Goedel-Prover-V2$/i.test(s)) return { model: 'Goedel-Prover-V2-32B' };
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'dprivbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.15851',
  feed: 'https://arxiv.org/html/2604.15851',
  terms: 'Tables 2, 3, and 8 from the DPrivBench paper (arXiv:2604.15851, CC BY 4.0).',
  headline: 'Category 2 advanced differential privacy reasoning F1 score (scaled to %) with 95% confidence intervals across all 14 evaluated models.',
  aliases: {
    'DeepSeek-R1': 'deepseek-r1',
  },
  stats: {
    precision: { name: 'Category 2 Precision', unit: '%', better: 'higher' },
    recall: { name: 'Category 2 Recall', unit: '%', better: 'higher' },
    cat1Accuracy: { name: 'Category 1 Mechanism Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.15851');
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Category 1/i.test(x.caption));
    const t3 = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Category 2/i.test(x.caption));
    if (!t3) throw new Error('DPrivBench Table 3 not found');

    const cat1 = new Map<string, number>();
    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!name || /^Model-Avg$/i.test(name) || isRefRow(name)) continue;
        const acc = firstNum(r[1]);
        if (acc !== undefined) cat1.set(name.toLowerCase(), round(acc * 100, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const f1 = parsePm(r[1]);
      if (f1.val === undefined) continue;
      const prec = parsePm(r[2]).val;
      const rec = parsePm(r[3]).val;
      const c1 = cat1.get(name.toLowerCase());
      const { model, setting } = mapDPrivModel(name);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(f1.val * 100, 1),
        ...(f1.ci !== undefined ? { low: round((f1.val - f1.ci) * 100, 1), high: round((f1.val + f1.ci) * 100, 1) } : {}),
        metrics: {
          ...(prec !== undefined ? { precision: round(prec * 100, 1) } : {}),
          ...(rec !== undefined ? { recall: round(rec * 100, 1) } : {}),
          ...(c1 !== undefined ? { cat1Accuracy: c1 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
