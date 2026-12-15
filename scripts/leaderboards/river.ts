// RIVER (arXiv:2603.03985, Table 2): online video understanding benchmark covering Retro-Memory,
// Live-Perception, and Pro-Response across proprietary and open-source multimodal LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.03985';
const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanModel(name: string, llm: string): string {
  const base = name.trim();
  const cleanLlm = llm.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleanLlm || cleanLlm === '-') return base;
  if (/^InternVL2\.5$/i.test(base) && /InternLM-8B/i.test(cleanLlm)) return 'InternVL2.5-8B';
  if (/^Llava-Video$/i.test(base) && /Qwen2-7B/i.test(cleanLlm)) return 'LLaVA-Video-7B-Qwen2';
  if (/^VideoChat-Flash$/i.test(base) && /Qwen2-7B/i.test(cleanLlm)) return 'VideoChat-Flash-Qwen2-7B';
  return base;
}

const board: Leaderboard = {
  benchmark: 'river',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.03985',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean accuracy (%) across Retro-Memory (OE, MC) and Live-Perception (OE, MC) from Table 2, with streaming Pro-Response OE in parts.',
  parts: {
    retroMemoryOe: 'Retro-Memory OE',
    retroMemoryMc: 'Retro-Memory MC',
    livePerceptionOe: 'Live-Perception OE',
    livePerceptionMc: 'Live-Perception MC',
    proResponseStreamingOe: 'Pro-Response Streaming OE',
  },
  aliases: {
    'InternVL2.5-8B': 'internvl2-5-8b',
    'VideoChat-Flash-Qwen2-7B': 'videochat-flash-qwen2-7b-res448',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 14 &&
          t[0]?.[0] === 'Models' &&
          /Retro-Memory/i.test(t[0]?.join(' ') ?? '') &&
          /Live-Perception/i.test(t[0]?.join(' ') ?? ''),
      );
    if (!tbl) throw new Error('RIVER Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(3)) {
      const rawName = (r[0] ?? '').trim();
      const frames = (r[2] ?? '').trim();
      if (!rawName || rawName === (r[1] ?? '').trim()) continue;
      const rmOe = num(r[3]);
      const rmMc = num(r[4]);
      const lpOe = num(r[5]);
      const lpMc = num(r[6]);
      if (rmOe === undefined || rmMc === undefined || lpOe === undefined || lpMc === undefined) continue;
      const metrics: Record<string, number> = {
        retroMemoryOe: rmOe,
        retroMemoryMc: rmMc,
        livePerceptionOe: lpOe,
        livePerceptionMc: lpMc,
      };
      const prOe = num(r[9]);
      if (prOe !== undefined) metrics.proResponseStreamingOe = prOe;
      const setting = frames === '1fps' ? '1 fps' : /^\d+$/.test(frames) ? `${frames} frames` : frames;
      rows.push({
        model: cleanModel(rawName, r[1] ?? ''),
        setting,
        score: r2((rmOe + rmMc + lpOe + lpMc) / 4),
        metrics,
      });
    }
    return checked(rows, 11);
  },
};

export default board;
