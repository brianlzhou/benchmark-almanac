import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.59.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.24134';

export default {
  benchmark: 'vc4vg-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from VC4VG-Bench (ACL Anthology 2025.emnlp-main.59, Table 1), licensed under CC BY 4.0.',
  parts: {
    environment: { name: 'Environment', group: 'Dimension', unit: 'score', better: 'higher' },
    subject: { name: 'Subject', group: 'Dimension', unit: 'score', better: 'higher' },
    motion: { name: 'Motion', group: 'Dimension', unit: 'score', better: 'higher' },
    camera: { name: 'Camera', group: 'Dimension', unit: 'score', better: 'higher' },
    atmosphere_style: { name: 'Atmosphere & Style', group: 'Dimension', unit: 'score', better: 'higher' },
    necessity_l1: { name: 'Necessity Level 1', group: 'Necessity', unit: 'score', better: 'higher' },
    necessity_l2: { name: 'Necessity Level 2', group: 'Necessity', unit: 'score', better: 'higher' },
  },
  stats: {
    total_points: { name: 'Total Points', unit: 'count', better: 'higher' },
  },
  headline:
    'Total percentage score (0 to 100 scale) on VC4VG-Bench across five video-reconstruction dimensions and two necessity tiers from Table 1 of ACL Anthology 2025.emnlp-main.59. Undated Gemini 1.5 Pro checkpoints are guarded, and prompt-engineered variants (MiraData, VC4VG) carry explicit settings.',
  aliases: {
    'VideoLLaMA3-7B': 'videollama3-7b',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'LLaVA-Video-7B': 'llava-video-7b-qwen2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Environment\s+Subject\s+Motion\s+Camera\s+Atmosphere/i,
      /Table 1:\s*Quantitative captioning evaluation results/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s{2,}((?:\d+\/\d+(?:\.\d+)?\s+){7}\d+\/\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]).replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '').trim();
      const pairs = m[2]
        .trim()
        .split(/\s+/)
        .map((tok) => {
          const [pts, pct] = tok.split('/').map(Number);
          return { pts, pct };
        });
      if (pairs.length !== 8) continue;

      let model = rawName;
      let setting: string | undefined = 'free-generated';
      if (/^Qwen2VL-7B$/i.test(rawName)) {
        model = 'Qwen2-VL-7B-Instruct';
      } else if (/^Gemini 1\.5 Pro-MiraData$/i.test(rawName)) {
        model = guardSnapshot('Gemini 1.5 Pro');
        setting = 'MiraData prompt';
      } else if (/^Gemini 1\.5 Pro-VC4VG$/i.test(rawName)) {
        model = guardSnapshot('Gemini 1.5 Pro');
        setting = 'VC4VG prompt';
      } else if (/^LLaVA-Video-Gen-7B\(Ours\)$/i.test(rawName)) {
        model = 'LLaVA-Video-Gen-7B (Ours)';
        setting = 'VC4VG fine-tuned';
      } else {
        model = guardSnapshot(rawName);
      }

      rows.push({
        model,
        setting,
        score: pairs[7].pct,
        metrics: {
          environment: pairs[0].pct,
          subject: pairs[1].pct,
          motion: pairs[2].pct,
          camera: pairs[3].pct,
          atmosphere_style: pairs[4].pct,
          necessity_l1: pairs[5].pct,
          necessity_l2: pairs[6].pct,
          total_points: pairs[7].pts,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`vc4vg-bench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
