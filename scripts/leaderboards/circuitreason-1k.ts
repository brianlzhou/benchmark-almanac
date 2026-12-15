import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.09374';

// Section "Models and Inference Protocol" explicitly states:
// "Open models use their native thinking or deep-thinking mode."
const MODEL_MAP: Record<string, string> = {
  'GPT-5.6-sol': 'GPT-5.6 Sol',
  'Kimi-K2.6': 'Kimi K2.6',
  'Qwen3-VL-235B-A22B': 'Qwen3-VL-235B-A22B-Thinking',
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Thinking',
};

export default {
  benchmark: 'circuitreason-1k',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CircuitReason-1k (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY-SA 4.0.`,
  headline:
    'Overall accuracy (%) across all 1,000 electrical circuit analysis problems from Table 3, with accuracies by problem type and reasoning depth in parts.',
  parts: {
    dc: { name: 'DC Networks', group: 'Problem Type' },
    ac: { name: 'AC and Phasor', group: 'Problem Type' },
    transientFreq: { name: 'Transient and Frequency', group: 'Problem Type' },
    symbolic: { name: 'Symbolic and Signal', group: 'Problem Type' },
    mixed: { name: 'Mixed and General', group: 'Problem Type' },
    direct: { name: 'Direct', group: 'Reasoning Depth' },
    multiStep: { name: 'Multi-Step', group: 'Reasoning Depth' },
    longHorizon: { name: 'Long-Horizon', group: 'Reasoning Depth' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 3:/i.test(x.caption) && /CircuitReason-1k/i.test(x.caption),
    );
    if (!t) throw new Error('circuitreason-1k: Table 3 not found');

    const keys = [
      'dc',
      'ac',
      'transientFreq',
      'symbolic',
      'mixed',
      'direct',
      'multiStep',
      'longHorizon',
    ] as const;

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source MLLMs$/i.test(heading)) open = true;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Commercial Chatbot|Open-Source MLLMs/i.test(raw)) continue;

      const overall = firstNum(r[9]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`circuitreason-1k: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
