import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.2119.pdf';

// Model names from Appendix A.2 and Table 14 of the C-ReD Findings of ACL 2026 paper.
// Qwen2.5 and Qwen3 omit parameter counts; GPT-4o, GPT-3.5-Turbo, DeepSeek-V3, and Gemini-2.5-Flash omit snapshots.
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5': 'Qwen2.5 (size unspecified)',
  'Qwen3': 'Qwen3 (size unspecified)',
  'Doubao-1.5-pro': 'Doubao-1.5-Pro',
  'Claude-3.5-Haiku': 'Claude 3.5 Haiku',
};

const DOMAINS = ['film', 'composition', 'qa', 'news', 'academic'] as const;
const SETTINGS = [
  { name: 'Zero-shot', pairs: [[0, 1], [6, 7], [12, 13]] },
  { name: 'Few-shot', pairs: [[2, 3], [8, 9], [14, 15]] },
  { name: 'Rule-based', pairs: [[4, 5], [10, 11], [16, 17]] },
] as const;

const board: Leaderboard = {
  benchmark: 'c-red-chinese',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.2119/',
  feed: FEED,
  terms: 'Table 14 from the C-ReD Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean balanced Chinese AI-text detection accuracy (%) for LLM-as-detector models across all five C-ReD domains and three generators (Table 14), by prompting strategy, with per-domain accuracy in parts.',
  parts: {
    film: { name: 'Film Review', unit: '%' },
    composition: { name: 'Composition', unit: '%' },
    qa: { name: 'Q&A', unit: '%' },
    news: { name: 'News', unit: '%' },
    academic: { name: 'Academic Writing', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 14:\s*Results of LLM-base Detector Evaluation/, /Table 15:\s*LLM-as-detector results/, 15000);
    let domainIdx = -1;
    const byModel = new Map<string, number[][]>();

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Film Review\s*$/.test(line)) { domainIdx = 0; continue; }
      if (/^\s*Composition\s*$/.test(line)) { domainIdx = 1; continue; }
      if (/^\s*Q&A\s*$/.test(line)) { domainIdx = 2; continue; }
      if (/^\s*News\s*$/.test(line)) { domainIdx = 3; continue; }
      if (/^\s*Academic Writing\s*$/.test(line)) { domainIdx = 4; continue; }
      if (domainIdx < 0) continue;
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s+){17}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 18) continue;
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const grid = byModel.get(model) ?? [];
      grid[domainIdx] = nums;
      byModel.set(model, grid);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, grid] of byModel) {
      if (grid.filter(Boolean).length !== 5) {
        throw new Error(`C-ReD Table 14 incomplete domains for ${model}: ${grid.filter(Boolean).length}`);
      }
      for (const st of SETTINGS) {
        const metrics: Record<string, number> = {};
        let total = 0;
        for (let d = 0; d < 5; d++) {
          const vals = grid[d];
          const domAcc = st.pairs.reduce((s, [hi, ai]) => s + (vals[hi] + vals[ai]) / 2, 0) / st.pairs.length;
          metrics[DOMAINS[d]] = round(domAcc, 2);
          total += domAcc;
        }
        rows.push({
          model,
          setting: st.name,
          score: round(total / 5, 2),
          metrics,
        });
      }
    }
    if (rows.length < 24) throw new Error(`C-ReD Table 14 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
