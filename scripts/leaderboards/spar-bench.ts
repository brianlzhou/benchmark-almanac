// SPAR-Bench (arXiv:2503.22976, Table 4): spatial reasoning benchmark across low, medium, and high-level
// single-view and multi-view 3D spatial QA tasks on the full SPAR-Bench split.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2503.22976';

function cleanModel(raw: string): string {
  return raw
    .replace(/\s+[A-Z][a-zA-Z-]+\s+et\s+al\.[\s\S]*$/, '')
    .replace(/\s+\(\d{4}[a-z]?\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'spar-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2503.22976',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall average accuracy (%) on full SPAR-Bench from Table 4, with Low, Medium, and High spatial reasoning tier scores in parts.',
  parts: {
    low: 'Low-level spatial',
    medium: 'Medium-level spatial',
    high: 'High-level spatial',
  },
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'InternVL2-2B': 'internvl2-2b',
    'InternVL2-4B': 'internvl2-4b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2.5-2B': 'internvl2-5-2b',
    'InternVL2.5-4B': 'internvl2-5-4b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL2.5-26B': 'internvl2-5-26b',
    'InternVL2.5-38B': 'internvl2-5-38b',
    'LLaVA-OV-0.5B': 'llava-onevision-0-5b',
    'LLaVA-OV-7B': 'llava-onevision-7b',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 28 && t[0]?.length >= 25 && t[0]?.[0] === 'Methods' && t[0]?.[2] === 'Avg.');
    if (!tbl) throw new Error('SPAR-Bench Table 4 not found');

    let inFull = false;
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const first = (r[0] ?? '').trim();
      if (/SPAR-Bench \(full\)/i.test(first)) {
        inFull = true;
        continue;
      }
      if (!inFull) continue;
      const model = cleanModel(first);
      if (!model || /Chance Level|Human Level/i.test(model)) continue;
      const avg = num(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const low = num(r[3]); if (low !== undefined) metrics.low = low;
      const med = num(r[12]); if (med !== undefined) metrics.medium = med;
      const high = num(r[16]); if (high !== undefined) metrics.high = high;
      rows.push({ model, score: avg, metrics });
    }
    return checked(rows, 22);
  },
};

export default board;
