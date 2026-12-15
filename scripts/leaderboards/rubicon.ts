import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2704.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.4': 'GPT-5.4',
  'Gemini 3.1 Pro': 'Gemini 3.1 Pro',
  'Qwen3.5-397B': 'Qwen3.5-397B-A17B',
  'Kimi-K2.5': 'Kimi K2.5',
  'GLM-4.6V': 'GLM-4.6V',
  'Qwen3-VL-235B': 'Qwen3-VL-235B (variant unspecified)',
  'Gemma-3-27B': 'Gemma 3 27B',
  'Qwen3-VL-8B': 'Qwen3-VL-8B (variant unspecified)',
  'Gemma-3-12B': 'Gemma 3 12B',
  'Ministral-3-14B': 'Ministral-3-14B (variant unspecified)',
  'Ministral-3-8B': 'Ministral-3-8B (variant unspecified)',
};

const MODEL_NAMES = Object.keys(MODEL_MAP);
const MODEL_ALT = MODEL_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');

const board: Leaderboard = {
  benchmark: 'rubicon',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2704/',
  feed: FEED,
  terms: 'Tables 3, 4, and 6 from the RUBICON EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean accuracy (%) across RUBICON RQ1 simulation fidelity (Table 3), RQ2 unprompted and explicit foresight detection (Table 4), and RQ3 causal attribution (Table 6), with each task in parts.',
  parts: {
    simulation: { name: 'RQ1 Simulation Fidelity', unit: '%' },
    foresightUnprompted: { name: 'RQ2 Unprompted Foresight', unit: '%' },
    foresightExplicit: { name: 'RQ2 Explicit Foresight', unit: '%' },
    causalAttribution: { name: 'RQ3 Causal Attribution', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 3 (right column): RQ1 simulation fidelity
    const sec3 = sliceBetween(text, /Model\s+Mosaic\s+Chain\s+Tide\s+Avg/, /Table 3:\s*Results for RQ1 simulation fidelity/, 3000);
    const rq1 = new Map<string, number>();
    const re3 = new RegExp(`(${MODEL_ALT})\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+\\.\\d+)\\s*$`);
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(re3);
      if (m) rq1.set(cleanCell(m[1]), Number(m[5]));
    }

    // Table 4 (left column) & Table 6 (right column) share the same page block
    const sec46 = sliceBetween(text, /Unprompted\s+Explicit\s+Mosaic\s+Chain\s+Tide/, /Table 4:\s*Results for RQ2 foresight detection/, 3500);
    const rq2 = new Map<string, { unprompted: number; explicit: number }>();
    const rq3 = new Map<string, number>();
    const re4 = new RegExp(`^\\s*(${MODEL_ALT})\\s+(\\d+)\\s+\\.\\d+\\s+(\\d+)\\s+\\.\\d+\\s+(\\d+)\\s+\\.\\d+`);
    const re6 = new RegExp(`(${MODEL_ALT})\\s+\\d+\\s+\\d+\\s+\\d+\\s+\\d+\\s+\\d+\\s+\\d+\\s+(\\d+\\.\\d+)\\s*$`);
    for (const line of sec46.split(/\r?\n/)) {
      const m4 = line.match(re4);
      if (m4) rq2.set(cleanCell(m4[1]), { unprompted: Number(m4[2]), explicit: Number(m4[3]) });
      const m6 = line.match(re6);
      if (m6) rq3.set(cleanCell(m6[1]), Number(m6[2]));
    }

    if (rq1.size < 11 || rq2.size < 11 || rq3.size < 11) {
      throw new Error(`RUBICON parse incomplete: rq1=${rq1.size}, rq2=${rq2.size}, rq3=${rq3.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const raw of MODEL_NAMES) {
      const s1 = rq1.get(raw);
      const s2 = rq2.get(raw);
      const s3 = rq3.get(raw);
      if (s1 === undefined || !s2 || s3 === undefined) throw new Error(`RUBICON missing score for ${raw}`);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((s1 + s2.unprompted + s2.explicit + s3) / 4, 2),
        metrics: {
          simulation: s1,
          foresightUnprompted: s2.unprompted,
          foresightExplicit: s2.explicit,
          causalAttribution: s3,
        },
      });
    }
    return rows;
  },
};

export default board;
