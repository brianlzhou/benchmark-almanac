import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.807.pdf';

const MODEL_MAP: Record<string, string> = {
  SDXL: 'SDXL',
  'PixArt-Σ': 'PixArt-Sigma',
  'Qwen-Image': 'Qwen-Image',
  'Gemini 2.5 Flash Image': 'Gemini 2.5 Flash Image',
  'Gemini 3 Pro Image': 'Gemini 3 Pro Image',
};

const board: Leaderboard = {
  benchmark: 'sciflow-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.807/',
  feed: FEED,
  terms: 'Table 4 from the SciFlow-Bench ACL 2026 paper (2026.acl-long.807, ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  parts: {
    graphEasy: { name: 'Graph Easy', unit: 'score' },
    graphMedium: { name: 'Graph Medium', unit: 'score' },
    graphHard: { name: 'Graph Hard', unit: 'score' },
  },
  stats: {
    graphAvg: { name: 'Graph-Level Score (S_graph)', unit: 'score', better: 'higher' },
    textAvg: { name: 'Text-Level Score (S_text)', unit: 'score', better: 'higher' },
    imageAvg: { name: 'Image-Level Score (S_image)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Baseline Model\s+Type\s+Sgraph\s+Stext\s+Simage\s+Soverall/,
      /Table 4:\s*Main results on SciFlow-Bench/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.{2,35}?)\s+(?:Code-driven|Diffusion(?:\s*\([^)]+\))?|Autoregressive VLM)\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const nums = m.slice(2, 9).map(Number);
      const metrics = {
        graphEasy: nums[0],
        graphMedium: nums[1],
        graphHard: nums[2],
        graphAvg: nums[3],
        textAvg: nums[4],
        imageAvg: nums[5],
      };
      if (/^Graphviz\s*\(GPT-4o/i.test(raw)) {
        rows.push({
          model: guardSnapshot('GPT-4o'),
          harness: 'Graphviz DOT',
          score: nums[6],
          metrics,
        });
      } else {
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          score: nums[6],
          metrics,
        });
      }
    }
    if (rows.length < 6) throw new Error('SciFlow-Bench Table 4 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
