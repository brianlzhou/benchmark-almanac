import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.30561';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'human-creativity-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Human Creativity Benchmark (arXiv:2606.30561, Tables 1 and 5), licensed under CC BY 4.0.',
  parts: {
    prompt_adherence: { name: 'Prompt Adherence (1-5)', group: 'Scalar Ratings', unit: 'score', better: 'higher' },
    usability: { name: 'Usability (1-5)', group: 'Scalar Ratings', unit: 'score', better: 'higher' },
    visual_appeal: { name: 'Visual Appeal (1-5)', group: 'Scalar Ratings', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean human expert scalar rating (1 to 5 scale) averaged across Prompt Adherence, Usability, and Visual Appeal over each model evaluated domains and workflow phases (Ideation, Mockup, Refinement) from Table 5 of Human Creativity Benchmark (arXiv:2606.30561). Higher is better. Exact model identifiers follow Table 1 (claude-opus-4.6, gpt-5.3-codex, gemini-3.1-pro, qwen3.5-397b, gpt-image-1.5, gemini-3-pro-image, seedream-4.5, flux-2-pro, flux-2-max, kling-v3.0-pro, seedance-v1.5-pro, grok-imagine-video).',
  aliases: {
    'Claude 4.6': 'claude-opus-4-6',
    'GPT 5.3': 'gpt-5-3-codex',
    'Gemini 3.1': 'gemini-3-1-pro',
    'Qwen 3.5': 'qwen3-5-397b-a17b',
    'GPT Image 1.5': 'gpt-image-1-5',
    'Gemini 3 Image': 'gemini-3-pro-image-preview-nano-banana-pro',
    'Seedream 4.5': 'seedream-4-5',
    'Flux 2 Pro': 'flux-2-pro',
    'Flux 2 Max': 'flux-2-max',
    'Kling 3.0': 'kling-v3-pro',
    'Seedance 1.5': 'seedance-v1-5-pro',
    'Grok Imagine': 'grok-imagine-video',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 5\.\s*Mean scalar ratings/i.test(t.caption) &&
        t.rows.some((r) => r.includes('Claude 4.6')),
    );
    if (!tbl) throw new Error('human-creativity-benchmark: Table 5 not found');

    const acc = new Map<string, { pa: number[]; us: number[]; va: number[] }>();
    for (const r of tbl.rows) {
      const nums: number[] = [];
      let model = '';
      for (let i = r.length - 1; i >= 0; i--) {
        const v = firstNum(r[i]);
        if (v !== undefined && nums.length < 3) {
          nums.unshift(v);
        } else if (nums.length === 3 && r[i].trim()) {
          model = r[i].trim();
          break;
        }
      }
      if (!model || model === 'Model' || isRefRow(model) || nums.length !== 3) continue;
      if (!acc.has(model)) acc.set(model, { pa: [], us: [], va: [] });
      const entry = acc.get(model)!;
      entry.pa.push(nums[0]);
      entry.us.push(nums[1]);
      entry.va.push(nums[2]);
    }

    const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const rows: LeaderboardRow[] = [];
    for (const [model, g] of acc) {
      const pa = round(avg(g.pa), 2);
      const us = round(avg(g.us), 2);
      const va = round(avg(g.va), 2);
      rows.push({
        model,
        score: round((pa + us + va) / 3, 2),
        metrics: {
          prompt_adherence: pa,
          usability: us,
          visual_appeal: va,
        },
      });
    }
    if (rows.length < 10) {
      throw new Error(`human-creativity-benchmark: expected >=10 models, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
