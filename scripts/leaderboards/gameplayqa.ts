import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.acl-long.1585/';
const PDF_URL = 'https://aclanthology.org/2026.acl-long.1585.pdf';

// Exact identifiers from Table 8 ("Inference configurations")
const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'GPT-5 Mini': 'GPT-5 mini',
  'GPT-5 Nano': 'GPT-5 nano',
  'Gemini 2.5 Pro': guardSnapshot('Gemini 2.5 Pro'),
  'Gemini 3 Flash': 'Gemini 3 Flash',
  'Gemini 2.5 Flash': guardSnapshot('Gemini 2.5 Flash'),
  'Claude 4.5 Sonnet': 'Claude Sonnet 4.5',
  'Claude 4.5 Haiku': 'Claude Haiku 4.5',
  'Seed 1.6': 'Doubao-Seed-1.6',
  'Seed 1.6 Flash': 'Seed-1.6-Flash',
  'Qwen3 VL 235B': 'Qwen3-VL-235B-A22B-Instruct',
  'Qwen3 VL 30B': 'Qwen3-VL-30B-A3B-Instruct',
  'Qwen3 VL 8B': 'Qwen3-VL-8B-Instruct',
  'Gemma 3 27B': 'Gemma 3 27B',
  'Gemma 3 12B': 'Gemma 3 12B',
  'Gemma 3 4B': 'Gemma 3 4B',
};

const CATS = [
  'actRec', 'staRec', 'objRec', 'evtRec', 'soc',
  'xEnt', 'tsRef', 'timLoc', 'absRec', 'occCnt', 'order', 'intent',
  'syncRef', 'xVOrd', 'povId',
] as const;

const board: Leaderboard = {
  benchmark: 'gameplayqa',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 3 and 8 from ACL 2026 (ACL Anthology, CC BY 4.0).',
  parts: {
    actRec: { name: 'Action Recognition', group: 'L1 Single Ref.' },
    staRec: { name: 'State Recognition', group: 'L1 Single Ref.' },
    objRec: { name: 'Object Recognition', group: 'L1 Single Ref.' },
    evtRec: { name: 'Event Recognition', group: 'L1 Single Ref.' },
    soc: { name: 'Static Object Count', group: 'L1 Single Ref.' },
    xEnt: { name: 'Cross-Entity Referring', group: 'L2 Temporal' },
    tsRef: { name: 'Timestamp Referring', group: 'L2 Temporal' },
    timLoc: { name: 'Time Localization', group: 'L2 Temporal' },
    absRec: { name: 'Absence Recognition', group: 'L2 Temporal' },
    occCnt: { name: 'Occurrence Count', group: 'L2 Temporal' },
    order: { name: 'Ordering', group: 'L2 Temporal' },
    intent: { name: 'Intent Identification', group: 'L2 Temporal' },
    syncRef: { name: 'Sync-Referring', group: 'L3 Cross-Video' },
    xVOrd: { name: 'Cross-Video Ordering', group: 'L3 Cross-Video' },
    povId: { name: 'POV Identification', group: 'L3 Cross-Video' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Sec = sliceBetween(text, /L1 \(Single Ref\.\)\s+L2 \(Temporal\)\s+L3 \(Cross-Video\)/i, /Table\s+3:\s+Model performance across task categories/i, 6000);

    const rows: LeaderboardRow[] = [];
    for (const line of t3Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9. -]+?)\s{2,}((?:\d+\.\d+\s+){15}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (/^(?:Human|All Models)$/i.test(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 16) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < CATS.length; i++) metrics[CATS[i]] = nums[i + 1];
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: nums[0],
        metrics,
      });
    }

    if (rows.length !== 16) {
      throw new Error(`gameplayqa: expected 16 models in Table 3, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
