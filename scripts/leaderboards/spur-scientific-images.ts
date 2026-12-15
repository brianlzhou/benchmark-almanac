import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.27604';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints verified verbatim from Table 7 of arXiv:2604.27604.
const KNOWN: Record<string, string> = {
  'Gemini 3 Pro Preview': 'gemini-3-pro',
  'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
  'Gemini 2.5 Pro Preview': 'gemini-2-5-pro-jun-2025',
  'GPT-5.1': 'gpt-5-1',
  'OpenAI o4-mini': 'o4-mini',
  'Doubao-Seed-1.6': 'doubao-seed-1-6',
  'GPT-4o': 'gpt-4o-nov-2024',
  'Grok 4.1 Fast': 'grok-4-1-fast',
  'GLM-4.5V': 'glm-4-5v',
  'Ministral 3 14B': 'ministral-3-14b',
  'Ministral 3 8B': 'ministral-3-8b-instruct',
  'Llama 4 Maverick': 'llama-4-maverick',
  'Qwen3-VL-30B-A3B-Thinking': 'qwen3-vl-30b-a3b-thinking',
  'InternVL3-78B': 'internvl3-78b',
  'Mistral Small 3.1': 'mistral-small-3-1',
  'Qwen3-VL-30B-A3B-Instruct': 'qwen3-vl-30b-a3b-instruct',
  'Gemma 3 27B': 'gemma-3-27b',
  'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  'LLaVA-v1.5-13B': 'llava-v1-5-13b',
  'LLaVA-OneVision-7B': 'llava-onevision-7b',
};

export default {
  benchmark: 'spur-scientific-images',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SPUR (arXiv:2604.27604, Table 3 and Table 7), available under the arXiv perpetual non-exclusive license.',
  parts: {
    perception: { name: 'Panel-Level Perception', group: 'Cognitive Stage' },
    cross_panel: { name: 'Cross-Panel Understanding', group: 'Cognitive Stage' },
    expert_reasoning: { name: 'Expert-Level Reasoning', group: 'Cognitive Stage' },
    np: { name: 'Numeral Perception (NP)', group: 'Task' },
    mp: { name: 'Marker Perception (MP)', group: 'Task' },
    il: { name: 'Item Localization (IL)', group: 'Task' },
    ta: { name: 'Text Alignment (TA)', group: 'Task' },
    het_int: { name: 'Heterogeneous Integration (HI)', group: 'Task' },
    qual: { name: 'Qualitative Inference', group: 'Task' },
    quant: { name: 'Quantitative Inference', group: 'Task' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => /Gemini 3 Pro Preview/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('spur-scientific-images: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(Proprietary MLLMs|Open-Source MLLMs)$/i.test(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 11) continue;
      const [np, mp, il, perception, ta, hi, crossPanel, qual, quant, expertReasoning, overall] =
        nums;

      let model = raw;
      let setting: string | undefined;
      if (/\(thinking\)$/i.test(raw)) {
        model = raw.replace(/\s*\(thinking\)$/i, '').trim();
        setting = 'thinking';
      } else if (/^OpenAI o4-mini-high$/i.test(raw)) {
        model = 'OpenAI o4-mini';
        setting = 'high';
      }

      rows.push({
        model,
        score: overall,
        ...(setting ? { setting } : {}),
        metrics: {
          perception,
          cross_panel: crossPanel,
          expert_reasoning: expertReasoning,
          np,
          mp,
          il,
          ta,
          het_int: hi,
          qual,
          quant,
        },
      });
    }
    if (rows.length !== 20) {
      throw new Error(`spur-scientific-images: expected 20 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
