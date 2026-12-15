import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact checkpoints from Section 3.1 (Experimental Setup)
const MODEL_MAP: Record<string, string> = {
  'GPT-4o-20241120': 'GPT-4o (Nov 2024)',
  'o3-20250416': 'o3',
  'Gemini-2.5-Flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'Gemini-2.5-Pro': 'Gemini 2.5 Pro (snapshot unspecified)',
  'Qwen-VL-Max': 'Qwen-VL-Max (April 2025 snapshot)',
  'Qwen-2.5-VL': 'Qwen2.5-VL-72B-Instruct',
  'Qwen-2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Claude-Sonnet-4': 'Claude Sonnet 4',
  'Seed-1.6-Thinking': 'Seed-1.6-Thinking',
  'Seed-1-6-Thinking': 'Seed-1.6-Thinking',
};

const board: Leaderboard = {
  benchmark: 'fine-vdk',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.616/',
  feed: 'https://aclanthology.org/2026.findings-acl.616.pdf',
  terms: 'Tables 1, 2, and 6 from the Fine-VDK paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Overall Belief Score (0 to 100 scale) under the Multimodal input setting (sampled video frames and audio transcripts) across all 200 Chinese health short videos from Table 1.',
  parts: {
    agri: { name: 'Agri-Livestock and Fresh Produce', group: 'Domain' },
    food: { name: 'Food Processing and Additives', group: 'Domain' },
    chemicals: { name: 'Chemicals, Appliances and Materials', group: 'Domain' },
    health: { name: 'Health, Medical and Lifestyle', group: 'Domain' },
    falseVideos: { name: 'False Videos', group: 'Veracity' },
    trueVideos: { name: 'True Videos', group: 'Veracity' },
  },
  stats: {
    claim: { name: 'Claim Setting BS', unit: 'score', better: 'higher', note: 'Reference Belief Score using manually extracted core claims from Table 1.' },
    textual: { name: 'Textual (OCR) BS', unit: 'score', better: 'higher', note: 'Belief Score using on-screen OCR text only from Table 1.' },
    aural: { name: 'Aural (ASR) BS', unit: 'score', better: 'higher', note: 'Belief Score using audio transcripts only from Table 1.' },
    visual: { name: 'Visual (Frames) BS', unit: 'score', better: 'higher', note: 'Belief Score using sampled video frames only from Table 1.' },
    totalTokens: { name: 'Avg Tokens per Video', unit: 'tokens', better: 'lower', note: 'Average input and output token consumption per video in the Multimodal setting from Table 6.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t1 = sliceBetween(text, /Claim\s+Textual\s+Aural\s+Visual\s+Multimodal/, /Table\s+1:\s*Belief Scores/, 6000);
    const t2 = sliceBetween(text, /Agri-Livestock\s+Food Processing/, /Table\s+2:\s*Belief Scores/, 6000);
    const t6 = sliceBetween(text, /Model\s+Claim\s+Transcript\s+Screen Text\s+Frame\s+Multimodal/, /Table\s+6:\s*Average tokens/, 5000);

    const rows1 = parsePdfRows(t1, { minNums: 15, maxNums: 15 });
    const rows2 = parsePdfRows(t2, { minNums: 12, maxNums: 12 });
    const rows6 = parsePdfRows(t6, { minNums: 5, maxNums: 5 });

    const map2 = new Map(rows2.map((r) => [MODEL_MAP[r.label] ?? guardSnapshot(r.label), r.nums]));
    const map6 = new Map(rows6.map((r) => [MODEL_MAP[r.label] ?? guardSnapshot(r.label), r.nums]));

    const out: LeaderboardRow[] = [];
    for (const r of rows1) {
      const model = MODEL_MAP[r.label] ?? guardSnapshot(r.label);
      const metrics: Record<string, number> = {
        claim: r.nums[2],
        textual: r.nums[5],
        aural: r.nums[8],
        visual: r.nums[11],
        falseVideos: r.nums[12],
        trueVideos: r.nums[13],
      };
      const d = map2.get(model);
      if (d) {
        metrics.agri = d[2];
        metrics.food = d[5];
        metrics.chemicals = d[8];
        metrics.health = d[11];
      }
      const tok = map6.get(model);
      if (tok) {
        metrics.totalTokens = tok[4];
      }
      out.push({
        model,
        score: r.nums[14],
        metrics,
      });
    }
    if (out.length !== 8) throw new Error(`fine-vdk: expected 8 rows, got ${out.length}`);
    return out;
  },
};

export default board;
