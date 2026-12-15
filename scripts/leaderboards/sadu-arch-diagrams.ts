import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function mapSaduModel(raw: string): string {
  const s = raw.trim().replace(/-preview$/i, '');
  if (/^gpt-4o-mini$/i.test(s)) return 'GPT-4o-mini';
  if (/^qwen-2\.5-VL-(\d+B)$/i.test(s)) return s.replace(/^qwen-2\.5-VL-/i, 'Qwen2.5-VL-') + '-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'sadu-arch-diagrams',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.04009',
  feed: 'https://arxiv.org/html/2604.04009',
  terms: 'Tables 2, 3, 4, 7, and 9 from the SADU paper (arXiv:2604.04009, CC BY 4.0).',
  headline: 'Overall accuracy (%) across 2,431 software architecture diagram QA pairs spanning Behavioral, Structural, and Entity-Relationship diagrams.',
  parts: {
    behavioral: 'Behavioral Diagrams',
    structural: 'Structural Diagrams',
    er: 'Entity-Relationship Diagrams',
  },
  stats: {
    outputTokens: { name: 'Mean completion tokens', unit: 'tokens', better: 'lower' },
    countingMae: { name: 'Counting MAE', unit: 'score', better: 'lower' },
    retrievalF1: { name: 'Retrieval F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.04009');
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Accuracy for different VLMs/i.test(x.caption));
    const t3 = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /Mean completion token usage/i.test(x.caption));
    const t4 = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /MAE for counting problems/i.test(x.caption));
    const t7 = tables.find((x) => /Table\s+7\b/i.test(x.caption) && /Error analysis for retrieval problems/i.test(x.caption));
    const t9 = tables.find((x) => /Table\s+9\b/i.test(x.caption) && /Different thinking levels/i.test(x.caption));
    if (!t2) throw new Error('SADU Table 2 not found');

    const tokMap = new Map<string, number>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const k = r[0]?.trim().toLowerCase() ?? '';
        const v = firstNum(r[4]);
        if (k && v !== undefined) tokMap.set(k, v);
      }
    }
    const maeMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const k = r[0]?.trim().toLowerCase() ?? '';
        const v = firstNum(r[4]);
        if (k && v !== undefined) maeMap.set(k, v);
      }
    }
    const f1Map = new Map<string, number>();
    if (t7) {
      for (const r of t7.rows.slice(1)) {
        const k = r[0]?.trim().toLowerCase() ?? '';
        const v = firstNum(r[3]);
        if (k && v !== undefined) f1Map.set(k, round(v * 100, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const behavioral = firstNum(r[1]);
      const structural = firstNum(r[2]);
      const er = firstNum(r[3]);
      const all = firstNum(r[4]);
      if (all === undefined) continue;
      const k = name.toLowerCase();
      const outputTokens = tokMap.get(k);
      const countingMae = maeMap.get(k);
      const retrievalF1 = f1Map.get(k);
      rows.push({
        model: mapSaduModel(name),
        score: all,
        metrics: {
          ...(behavioral !== undefined ? { behavioral } : {}),
          ...(structural !== undefined ? { structural } : {}),
          ...(er !== undefined ? { er } : {}),
          ...(outputTokens !== undefined ? { outputTokens } : {}),
          ...(countingMae !== undefined ? { countingMae } : {}),
          ...(retrievalF1 !== undefined ? { retrievalF1 } : {}),
        },
      });
    }

    if (t9) {
      for (const r of t9.rows.slice(1)) {
        const level = r[0]?.trim().toLowerCase() ?? '';
        const promptType = r[1]?.trim().toLowerCase() ?? '';
        if (promptType !== 'full' || (level !== 'low' && level !== 'high')) continue;
        const behavioral = firstNum(r[2]);
        const structural = firstNum(r[3]);
        const er = firstNum(r[4]);
        const all = firstNum(r[5]);
        if (all === undefined) continue;
        rows.push({
          model: 'Gemini 3 Flash',
          setting: level,
          score: all,
          metrics: {
            ...(behavioral !== undefined ? { behavioral } : {}),
            ...(structural !== undefined ? { structural } : {}),
            ...(er !== undefined ? { er } : {}),
          },
        });
      }
    }

    return rows;
  },
};

export default board;
