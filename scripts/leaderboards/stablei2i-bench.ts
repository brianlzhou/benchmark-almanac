import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.04453';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen3VL-8B-Instruct': 'qwen3-vl-8b-instruct',
  'Qwen3VL-32B-Instruct': 'qwen3-vl-32b-instruct',
  'InternVL-3.5-8B': 'internvl3-5-8b',
  'InternVL-3.5-38B': 'internvl3-5-38b',
  'Grok-4.1': 'grok-4-1',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
  'Gemini-3-pro': 'gemini-3-pro',
  'GPT-5': 'gpt-5',
};

export default {
  benchmark: 'stablei2i-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from StableI2I (arXiv:2605.04453, Section 5.1 Figure 6 table), licensed under CC BY-NC-SA 4.0.',
  parts: {
    strict_structure: { name: 'Strict Structure', group: 'Strict Accuracy', unit: '%', better: 'higher' },
    strict_semantic: { name: 'Strict Semantic', group: 'Strict Accuracy', unit: '%', better: 'higher' },
    strict_low_level: { name: 'Strict Low-level', group: 'Strict Accuracy', unit: '%', better: 'higher' },
    binary_avg: { name: 'Binary Average', group: 'Binary Accuracy', unit: '%', better: 'higher' },
    binary_structure: { name: 'Binary Structure', group: 'Binary Accuracy', unit: '%', better: 'higher' },
    binary_semantic: { name: 'Binary Semantic', group: 'Binary Accuracy', unit: '%', better: 'higher' },
    binary_low_level: { name: 'Binary Low-level', group: 'Binary Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Average Strict Accuracy (%) on StableI2I-Bench across Structure, Semantic, and Low-level error dimensions from Section 5.1 (Figure 6 table) of arXiv:2605.04453. Higher is better. Undated Gemini-2.5-pro and GPT-4o remain unlinked, and the task-trained StableI2I checkpoint is listed separately.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseAllHtmlTables(html);
    const tbl = tables.find(
      (t) =>
        t.rows.some((r) => /Binary Accuracy/i.test(r.join(' ')) && /Strict Accuracy/i.test(r.join(' '))) &&
        t.rows.some((r) => r[0] === 'Qwen3VL-8B-Instruct' && r[1] === '36.60'),
    );
    if (!tbl) throw new Error('stablei2i-bench: main comparison table (Figure 6) not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Models|Open-Source Models|Proprietary Models)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [binStruct, binSem, binLow, binAvg, strStruct, strSem, strLow, strAvg] = nums;

      let model: string;
      let setting: string | undefined;
      if (raw === 'Claude-Sonnet-4.5-think') {
        model = 'Claude-Sonnet-4.5';
        setting = 'Thinking';
      } else if (raw === 'StableI2I') {
        model = 'StableI2I (Qwen3-VL-8B-Instruct SFT+RL)';
      } else if (ALIASES[raw]) {
        model = raw;
      } else {
        model = guardSnapshot(raw);
      }

      rows.push({
        model,
        score: strAvg,
        ...(setting ? { setting } : {}),
        metrics: {
          strict_structure: strStruct,
          strict_semantic: strSem,
          strict_low_level: strLow,
          binary_avg: binAvg,
          binary_structure: binStruct,
          binary_semantic: binSem,
          binary_low_level: binLow,
        },
      });
    }
    if (rows.length !== 12) {
      throw new Error(`stablei2i-bench: expected 12 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
