import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxSpanTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.23238';

// Paper v3 is dated Oct 26, 2026 (post-Aug 2026), so undated DeepSeek-V4-Pro and DeepSeek-V4-Flash
// are guarded via { postAug2026: true }. Section 4 explicitly states that Qwen3-30B-I and
// Qwen3-30B-T are the separate Qwen3-30B-Instruct and Qwen3-30B-Thinking (2507) checkpoints.
function normalizeRow(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (s === 'DeepSeek-V4-Flash-NT') {
    return { model: guardSnapshot('DeepSeek-V4-Flash', { postAug2026: true }), setting: 'Non-thinking' };
  }
  if (s === 'DeepSeek-V4-Flash-T') {
    return { model: guardSnapshot('DeepSeek-V4-Flash', { postAug2026: true }), setting: 'Thinking' };
  }
  if (s === 'MiniMax-M3-NT') return { model: 'MiniMax-M3', setting: 'Non-thinking' };
  if (s === 'MiniMax-M3-T') return { model: 'MiniMax-M3', setting: 'Thinking' };
  if (s === 'Qwen3-30B-I') return { model: 'Qwen3-30B-A3B-Instruct-2507' };
  if (s === 'Qwen3-30B-T') return { model: 'Qwen3-30B-A3B-Thinking-2507' };
  return { model: guardSnapshot(s, { postAug2026: true }) };
}

export default {
  benchmark: 'hologicbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HOLogicBench (arXiv:${ARXIV}) HTML Table 3 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall answer accuracy (%) across all five higher-order logic reasoning categories from Table 3, with per-category accuracies in parts and overall BERTScore F1 and ROSCOE semantic-alignment precision in stats.',
  aliases: {
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'MiniMax-M2.5': 'minimax-m2-5',
    'MiniMax-M2.7': 'minimax-m2-7',
    'MiniMax-M3': 'minimax-m3',
    'GLM-5.3-Flash': 'glm-5-3-flash',
    'Kimi-K2.6': 'kimi-k2-6',
    'GPT-5.4-Mini': 'gpt-5-4-mini',
    'Qwen3-30B-A3B-Instruct-2507': 'qwen3-30b-a3b-instruct-jul-2025',
    'Qwen3-30B-A3B-Thinking-2507': 'qwen3-30b-a3b-thinking-jul-2025',
  },
  parts: {
    pr: { name: 'Policy Relation' },
    pt: { name: 'Policy Transformation' },
    pc: { name: 'Policy Composition' },
    ps: { name: 'Policy Selection' },
    pq: { name: 'Policy Quantification' },
  },
  stats: {
    bertScoreF1: { name: 'BERTScore F1', unit: 'score', better: 'higher' },
    roscoeSap: { name: 'ROSCOE Semantic-Alignment Precision', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /HOLogicBench by HOL reasoning type/i.test(x.caption),
    );
    if (!t) throw new Error('hologicbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[16]);
      if (score === undefined) continue;

      const { model, setting } = normalizeRow(raw);
      const metrics: Record<string, number> = {};
      const partCols: [string, number][] = [
        ['pr', 1], ['pt', 4], ['pc', 7], ['ps', 10], ['pq', 13],
      ];
      for (const [k, idx] of partCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      const bf1 = firstNum(r[17]);
      const sap = firstNum(r[18]);
      if (bf1 !== undefined) metrics.bertScoreF1 = round(bf1, 4);
      if (sap !== undefined) metrics.roscoeSap = round(sap, 4);

      const row: LeaderboardRow = {
        model,
        score: round(score, 2),
        metrics,
      };
      if (setting) row.setting = setting;
      rows.push(row);
    }

    if (rows.length < 16) throw new Error(`hologicbench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
