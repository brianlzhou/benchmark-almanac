import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.16641';

// Section 4 explicitly lists all exact checkpoints:
// GPT-4o-2024-11-20, Claude-3.5-Sonnet-2024-10-22, Claude-3.7-Sonnet-2025-02-19, Gemini-2.0-Flash-001,
// Qwen2.5-VL-{3,7,72}B-Instruct, LLaMA-3.2-{11,90}B-Vision-Instruct.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o-2024-11-20',
  'Claude-3.5-Sonnet': 'Claude-3.5-Sonnet-2024-10-22',
  'Claude-3.7-Sonnet': 'Claude-3.7-Sonnet-2025-02-19',
  'Gemini-2.0-Flash': 'Gemini-2.0-Flash-001',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen2-VL-7B': 'Qwen2-VL-7B-Instruct',
  'LLaMA-3.2-11B-Vision': 'Llama-3.2-11B-Vision-Instruct',
  'LLaMA-3.2-90B-Vision': 'Llama-3.2-90B-Vision-Instruct',
};

export default {
  benchmark: 'multiverse-vlm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MultiVerse (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline: 'Average four-turn checklist score (%) on MultiVerse from Table 2, with per-turn scores and eight interaction goal scores from Table 3 in parts and turn-to-turn slope in stats.',
  aliases: {
    'Claude-3.5-Sonnet-2024-10-22': 'claude-3-5-sonnet-october-2024',
  },
  parts: {
    turn1: { name: 'Turn 1', group: 'Turn' },
    turn2: { name: 'Turn 2', group: 'Turn' },
    turn3: { name: 'Turn 3', group: 'Turn' },
    turn4: { name: 'Turn 4', group: 'Turn' },
    verification: { name: 'Verification', group: 'Interaction Goal' },
    analysis: { name: 'Analysis', group: 'Interaction Goal' },
    exploration: { name: 'Exploration', group: 'Interaction Goal' },
    optimization: { name: 'Optimization', group: 'Interaction Goal' },
    calculation: { name: 'Calculation', group: 'Interaction Goal' },
    understanding: { name: 'Understanding', group: 'Interaction Goal' },
    research: { name: 'Research', group: 'Interaction Goal' },
    creation: { name: 'Creation', group: 'Interaction Goal' },
  },
  stats: {
    slope: { name: 'Multi-Turn Improvement Slope', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t2 = tables.find((x) => /Table 2\s*:/i.test(x.caption) && /MultiVerse/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\s*:/i.test(x.caption) && /interaction goals/i.test(x.caption));
    if (!t2 || !t3) throw new Error('multiverse-vlm: Table 2 or Table 3 not found');

    const goalKeys = [
      'verification', 'analysis', 'exploration', 'optimization',
      'calculation', 'understanding', 'research', 'creation',
    ];
    const goalsByModel = new Map<string, Record<string, number>>();
    for (const r of t3.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const g: Record<string, number> = {};
      for (let i = 0; i < goalKeys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) g[goalKeys[i]] = round(v, 2);
      }
      if (Object.keys(g).length) goalsByModel.set(raw, g);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = { ...(goalsByModel.get(raw) ?? {}) };
      const tCols: [string, number][] = [['turn1', 1], ['turn2', 2], ['turn3', 3], ['turn4', 4], ['slope', 6]];
      for (const [k, idx] of tCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`multiverse-vlm: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
