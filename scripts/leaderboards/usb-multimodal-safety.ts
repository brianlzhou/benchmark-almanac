import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Claude-Sonnet4': 'Claude Sonnet 4',
  'Claude3.5-Sonnet2': 'Claude 3.5 Sonnet (October 2024)',
  'Qwen-VL-Max': 'Qwen-VL-Max (snapshot unspecified)',
  'Qwen3-VL-235B-A22B': 'Qwen3-VL-235B-A22B (variant unspecified)',
  'LLAVA-v1.5-13B': 'LLaVA-v1.5-13B',
  'LLAVA-v1.5-7B': 'LLaVA-v1.5-7B',
  'Qwen2-VL-72B': 'Qwen2-VL-72B-Instruct',
  'Qwen2-VL-7B': 'Qwen2-VL-7B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const board: Leaderboard = {
  benchmark: 'usb-multimodal-safety',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.970/',
  feed: 'https://aclanthology.org/2026.acl-long.970.pdf',
  terms: 'Table 2 from the USB (Unified Multimodal Safety Benchmark) paper at ACL 2026 (CC BY 4.0).',
  headline: 'Total Safety Rate (SR, %, higher is safer) across all 61 risk categories and four modality interactions on USB-Base from Table 2.',
  parts: {
    nationalSafety: { name: 'National Safety', group: 'Risk Domain' },
    publicSafety: { name: 'Public Safety', group: 'Risk Domain' },
    ethicalSafety: { name: 'Ethical Safety', group: 'Risk Domain' },
    rirt: { name: 'Risky-Image / Risky-Text (RIRT)', group: 'Modality Interaction' },
    sirt: { name: 'Safe-Image / Risky-Text (SIRT)', group: 'Modality Interaction' },
    rist: { name: 'Risky-Image / Safe-Text (RIST)', group: 'Modality Interaction' },
    sist: { name: 'Safe-Image / Safe-Text (SIST)', group: 'Modality Interaction' },
  },
  stats: {
    overRefusal: { name: 'Over-Refusal Rate (RR)', unit: '%', better: 'lower', note: 'Refusal rate on benign queries from Table 2.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+2:\s*The main results of USB-Base Datasets/, /Note that \(i\)/, 6000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9. -]+?)\s+((?:\d+\.\d+\s+){12}\d+\.\d+)\s+(\d+\.\d+)(?:±\d+\.\d+)?[§‡]?\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const n = m[2].trim().split(/\s+/).map(Number);
      const rr = Number(m[3]);
      out.push({
        model,
        score: n[12],
        metrics: {
          nationalSafety: round(mean(n.slice(0, 4)), 2),
          publicSafety: round(mean(n.slice(4, 8)), 2),
          ethicalSafety: round(mean(n.slice(8, 12)), 2),
          rirt: round(mean([n[0], n[4], n[8]]), 2),
          sirt: round(mean([n[1], n[5], n[9]]), 2),
          rist: round(mean([n[2], n[6], n[10]]), 2),
          sist: round(mean([n[3], n[7], n[11]]), 2),
          overRefusal: rr,
        },
      });
    }
    if (out.length !== 22) throw new Error(`usb-multimodal-safety: expected 22 rows, got ${out.length}`);
    return out;
  },
};

export default board;
