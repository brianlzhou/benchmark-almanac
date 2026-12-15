import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1414.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const thinking = /\(thinking\)\s*$/i.test(raw);
  const base = cleanCell(raw.replace(/\s*\(thinking\)\s*$/i, ''));
  const map: Record<string, string> = {
    'Qwen3-8B-Base': 'Qwen3-8B-Base',
    'Qwen3-8B': 'Qwen3-8B',
    'Qwen3-14B': 'Qwen3-14B',
    'Qwen3-32B': 'Qwen3-32B',
    'Llama-3.1-8B-Inst': 'Llama-3.1-8B-Instruct',
    'Llama-3.3-70B-Inst': 'Llama-3.3-70B-Instruct',
    'Gemma-3-12B-it': 'Gemma 3 12B',
    'Gemma-3-27B-it': 'Gemma 3 27B',
    'GPT-4.1': 'GPT-4.1',
    'Claude-Haiku-3.5': 'Claude 3.5 Haiku',
    'Claude-Sonnet-3.7': 'Claude 3.7 Sonnet',
    'Claude-Sonnet-4': 'Claude Sonnet 4',
  };
  return {
    model: map[base] ?? guardSnapshot(base),
    ...(thinking ? { setting: 'Thinking' } : {}),
  };
}

const board: Leaderboard = {
  benchmark: 'arggenbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1414/',
  feed: FEED,
  terms: 'Table 1 from the ArgGenBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot overall win rate (%) against human-verified reference arguments evaluated by GPT-4.1 (Table 1), with overall tie rate, instruction following win rate, argument quality win rate, length following, and ROUGE-L in stats.',
  stats: {
    overallTie: { name: 'Overall Tie Rate', unit: '%' },
    ifWin: { name: 'Instruction Following Win Rate', unit: '%', better: 'higher' },
    qualityWin: { name: 'Argument Quality Win Rate', unit: '%', better: 'higher' },
    lengthFollowing: { name: 'Length Following', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+R-L\s+LF/, /Table 1:\s*The performance of different models on ROUGE-L/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      // Stop before fine-tuned SFT / DPO blocks so fine-tunes never mix with zero-shot stock models
      if (/^\s*(?:SFT|DPO)\b/.test(line)) break;
      const cleaned = line.replace(/^\s*Zero-Shot\s+/, '  ');
      const m = cleaned.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s()]+?)\s{2,}((?:\d+\.\d+\s+){10}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: nums[8],
        metrics: {
          rougeL: nums[0],
          lengthFollowing: nums[1],
          ifWin: nums[2],
          qualityWin: nums[5],
          overallTie: nums[9],
        },
      });
      if (/^Claude-Sonnet-4/i.test(raw)) break;
    }
    if (rows.length !== 14) throw new Error(`ArgGenBench Table 1 zero-shot parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
