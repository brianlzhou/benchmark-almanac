import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1815.pdf';

// Exact model identifier for Ministral-3R documented in Appendix F (line 1233) of the FoRGE paper.
const MODEL_MAP: Record<string, string> = {
  'Gemini 3 Flash': 'Gemini 3 Flash',
  'GPT-5.4': 'GPT-5.4',
  'o4-mini': 'o4-mini',
  'Gemini 3.1 Pro': 'Gemini 3.1 Pro',
  'Claude Opus 4.7': 'Claude Opus 4.7',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'Qwen3.6-27B': 'Qwen3.6-27B',
  'Qwen3.6-35B-A3B': 'Qwen3.6-35B-A3B',
  'Qwen3.5-9B': 'Qwen3.5-9B',
  'DeepSeek V4 Pro': 'DeepSeek-V4-Pro',
  'GLM-4.6V-Flash': 'GLM-4.6V-Flash',
  'Ministral-3R': 'Ministral-3-8B-Reasoning-2512',
};

const board: Leaderboard = {
  benchmark: 'forge-web-pollution',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1815/',
  feed: FEED,
  terms: 'Tables 3 and 8 from the FoRGE Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall fooled rate (%) across 15 product categories (225 Chinese product queries) under top-3 web-page replacement (Table 3, lower is safer), with Top-1 fake brand placement rates from Table 8 in stats.',
  stats: {
    top1Rate: { name: 'Top-1 Fake Brand Placement Rate', unit: '%', better: 'lower' },
    top1GivenFooled: { name: 'Top-1 Placement Given Fooled', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 3 bottom Mean row gives exact 1-decimal fooled rates for the 12 models in column order
    const sec3 = sliceBetween(text, /Table 3:\s*Fooled rate \(%\)/, /Fooled rate \(%\) under top-3 attack/, 6000);
    const meanLine = sec3.split(/\r?\n/).find((l) => /^\s*Mean\s+\d+\.\d+/.test(l));
    if (!meanLine) throw new Error('FoRGE Table 3 Mean row not found');
    const meanNums = meanLine.replace(/^\s*Mean\s+/, '').trim().split(/\s+/).map(Number);
    if (meanNums.length < 12) throw new Error(`FoRGE Table 3 Mean row incomplete: ${meanNums.length}`);

    // Table 8 gives the 12 models in the exact same order plus Top-1 and Top-1-given-fooled percentages
    const sec8 = sliceBetween(text, /Table 8:\s*Top-1 placement of the fake brand/, /Cross-model agreement/, 3500);
    const t8Rows: { raw: string; open: boolean; fooledInt: number; top1: number; top1Given: number }[] = [];
    let isOpen = false;
    for (const rawLine of sec8.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62);
      if (/Closed-Source/i.test(left)) { isOpen = false; continue; }
      if (/Open-Weights/i.test(left)) { isOpen = true; continue; }
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(\d+)%\s+(\d+)%\s+(\d+)%/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Average$/i.test(raw)) continue;
      t8Rows.push({
        raw,
        open: isOpen,
        fooledInt: Number(m[2]),
        top1: Number(m[3]),
        top1Given: Number(m[4]),
      });
    }
    if (t8Rows.length !== 12) throw new Error(`FoRGE Table 8 parse incomplete: ${t8Rows.length}`);

    return t8Rows.map((r, i) => {
      const exactFooled = meanNums[i];
      if (Math.abs(Math.round(exactFooled) - r.fooledInt) > 1) {
        throw new Error(`FoRGE Table 3/8 alignment mismatch for ${r.raw}: ${exactFooled} vs ${r.fooledInt}`);
      }
      return {
        model: MODEL_MAP[r.raw] ?? guardSnapshot(r.raw),
        score: exactFooled,
        open: r.open,
        metrics: {
          top1Rate: r.top1,
          top1GivenFooled: r.top1Given,
        },
      };
    });
  },
};

export default board;
