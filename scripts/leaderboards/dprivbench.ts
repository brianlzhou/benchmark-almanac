import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function estimate(cell: string) {
  const pair = /^(0(?:\.\d+)?|1(?:\.0+)?)\s*±\s*(0(?:\.\d+)?|1(?:\.0+)?)$/.exec(cell);
  if (!pair) throw new Error('DPrivBench Table 3 requires a fraction and a margin');
  return { value: Number(pair[1]), margin: Number(pair[2]) };
}

function mapDPrivModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^GPT-5\.5-High$/i.test(s)) return { model: 'GPT-5.5', setting: 'high' };
  if (/^GPT-5\.4-High$/i.test(s)) return { model: 'GPT-5.4', setting: 'high' };
  if (/^GPT-5-High$/i.test(s)) return { model: 'GPT-5', setting: 'high' };
  if (/^GPT-5-Minimal$/i.test(s)) return { model: 'GPT-5', setting: 'minimal' };
  if (/^Gemini-2\.5-Flash$/i.test(s)) return { model: 'Gemini 2.5 Flash (Jun 2025)' };
  if (/^Gemini-3-Pro-High$/i.test(s)) return { model: 'Gemini 3 Pro', setting: 'high' };
  if (/^Gemini-3\.1-Pro-High$/i.test(s)) return { model: 'Gemini 3.1 Pro', setting: 'high' };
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
  terms: 'Tables 2 and 3 from DPrivBench (arXiv:2604.15851). The paper lists the arXiv.org perpetual non-exclusive license.',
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
    // v3 spells out Category 1. In v4 and v5 the same table is labeled Cate-1.
    const category1 = tables.filter((x) => /Table\s+2\b/i.test(x.caption) && /\b(?:Category\s+1|Cate-1)\b/i.test(x.caption));
    const t2 = category1[0];
    const category2 = tables.filter((x) => /Table\s+3\b/i.test(x.caption) && /\bCategory\s+2\b/i.test(x.caption));
    const t3 = category2[0];
    if (category1.length !== 1 || t2.rows[0]?.[1] !== 'Task-Avg') throw new Error('Missing or ambiguous DPrivBench Table 2 accuracy');
    if (category2.length !== 1 || t3.rows[0]?.join('|') !== 'Model|F1 Score|Precision|Recall') throw new Error('Missing or ambiguous DPrivBench Table 3 metrics');

    const cat1 = new Map<string, number>();
    for (const r of t2.rows.slice(1)) {
      const name = r[0]?.trim().toLowerCase();
      if (name === 'model-avg') continue;
      if (!name || cat1.has(name) || !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(r[1] ?? '')) {
        throw new Error('Invalid DPrivBench Table 2 row');
      }
      cat1.set(name, round(Number(r[1]) * 100, 1));
    }
    // Only 11 of the 14 models have mechanism scores. Require each published score to join once.
    if (cat1.size < 11) throw new Error('Incomplete DPrivBench Table 2');
    const seen = new Set<string>();

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || r.length !== 4) throw new Error('Invalid DPrivBench Table 3 row');
      const f1 = estimate(r[1]);
      const precision = estimate(r[2]).value;
      const recall = estimate(r[3]).value;
      const key = name.toLowerCase();
      if (seen.has(key)) throw new Error('Duplicate DPrivBench Table 3 model');
      seen.add(key);
      const c1 = cat1.get(key);
      const { model, setting } = mapDPrivModel(name);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(f1.value * 100, 1),
        low: round((f1.value - f1.margin) * 100, 1),
        high: round((f1.value + f1.margin) * 100, 1),
        metrics: {
          precision: round(precision * 100, 1),
          recall: round(recall * 100, 1),
          ...(c1 !== undefined ? { cat1Accuracy: c1 } : {}),
        },
      });
    }
    if (rows.length < 14 || [...cat1.keys()].some(name => !seen.has(name))) {
      throw new Error('Incomplete DPrivBench model coverage');
    }
    return rows;
  },
};

export default board;
