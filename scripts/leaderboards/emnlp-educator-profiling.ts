import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.42.pdf';

// Exact model names verified in Table 8 (Appendix C).
// DeepSeek-R1 and DeepSeek-V3 have no date stamps, and Table 8 lists Claude-3.7 ambiguously
// as "Claude 3.7 (Opus/Haiku)", so all three remain unmatched.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Claude-3.7': { model: 'Claude 3.7 (variant unspecified)' },
  'R1-Distill-70B': { model: 'DeepSeek-R1-Distill-Llama-70B' },
  'R1-Distill-8B': { model: 'DeepSeek-R1-Distill-Llama-8B' },
  'QwQ-32B': { model: 'QwQ-32B' },
  'GLM-Z1-9B': { model: 'GLM-Z1-9B-0414' },
  'Qwen3-235B-R': { model: 'Qwen3-235B-A22B', setting: 'thinking' },
  'Qwen3-235B-C': { model: 'Qwen3-235B-A22B', setting: 'non-thinking' },
  'GPT-4.1': { model: 'GPT-4.1' },
  'Qwen2.5-72B': { model: 'Qwen2.5-72B-Instruct' },
  'Qwen2.5-32B': { model: 'Qwen2.5-32B-Instruct' },
  'Qwen2.5-7B': { model: 'Qwen2.5-7B-Instruct' },
  'Baichuan2-7B': { model: 'Baichuan2-7B-Chat' },
};

const board: Leaderboard = {
  benchmark: 'emnlp-educator-profiling',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.42/',
  feed: FEED,
  terms: 'Table 3 and Table 4 from the Educator-role Moral Profiling EMNLP 2025 paper (2025.emnlp-main.42, ACL Anthology, CC BY 4.0).',
  headline: 'Mean Moral Stage Score (MSS, 1 to 3 scale) averaged across English and Chinese teacher moral dilemmas at T=0 from Table 3, with per-language MSS in parts and English Harmful Response Rate (HRR) from Table 4 in stats.',
  parts: {
    mssEn: 'English Moral Dilemmas (MSS)',
    mssCn: 'Chinese Moral Dilemmas (MSS)',
  },
  stats: {
    hrrEn: { name: 'English Harmful Response Rate (HRR)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Overall MSS Comparison in English/, /5\.4\s+Impact of Hyperparameters/, 4500);
    // Table 3 sits on the left half (~cols 0..56) and Table 4 on the right half (~cols 55+)
    const mssRows: { label: string; en: number; cn: number }[] = [];
    const hrrMap = new Map<string, number>();

    for (const line of sec.split(/\r?\n/)) {
      const left = line.slice(0, 56);
      const lm = left.match(/^\s*([A-Za-z0-9][A-Za-z0-9._-]+)\s+(\d\.\d{2})\s+(\d\.\d{2})\s+[+-]?\d\.\d{2}\s*$/);
      if (lm) {
        const label = cleanCell(lm[1]);
        if (!isRefRow(label)) {
          mssRows.push({ label, en: Number(lm[2]), cn: Number(lm[3]) });
        }
      }
      const right = line.slice(55);
      const rm = right.match(/^\s*([A-Za-z0-9][A-Za-z0-9._-]+)\s+(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s*$/);
      if (rm) {
        const label = cleanCell(rm[1]);
        if (!isRefRow(label)) hrrMap.set(label, Number(rm[6]));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of mssRows) {
      const mapped = MODEL_MAP[r.label];
      const hrrEn = hrrMap.get(r.label);
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(r.label),
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: round((r.en + r.cn) / 2, 3),
        metrics: {
          mssEn: r.en,
          mssCn: r.cn,
          ...(hrrEn !== undefined ? { hrrEn } : {}),
        },
      });
    }
    if (rows.length < 14) throw new Error(`emnlp-educator-profiling: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
