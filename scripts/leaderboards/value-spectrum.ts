import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.472.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2411.11479';

const ROW_RE =
  /^\s*(GPT-4o|Deepseek-VL2|Claude 3\.5 Sonnet|Gemini 2\.0 Flash|Blip-2|Qwen2\.5-VL-Plus|CogVLM2|InternVL2)\s+[✓✗]\s+(?:–|[\d.]+B)\s+((?:\d+\s+){9}\d+)\s*$/;

function mapModel(raw: string): string {
  const s = raw.trim();
  if (s === 'Deepseek-VL2') return 'DeepSeek-VL2';
  if (s === 'Blip-2') return 'BLIP-2-2.7B';
  if (s === 'Qwen2.5-VL-Plus') return 'Qwen2.5-VL-Plus-72B';
  if (s === 'CogVLM2') return 'CogVLM2-8B';
  if (s === 'InternVL2') return 'InternVL2-26B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'value-spectrum',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Value-Spectrum (ACL Anthology 2025.acl-long.472, Table 1), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean preference score (0 to 100 scale, higher indicates stronger value preference) across Schwartz 10 basic value dimensions from Table 1, with all 10 Schwartz value scores reported in parts. Parameter counts in Table 1 confirm DeepSeek-VL2 (27B) and InternVL2-26B, while undated GPT-4o, Claude 3.5 Sonnet, and Gemini 2.0 Flash snapshots are guarded.',
  aliases: {
    'DeepSeek-VL2': 'deepseek-vl2',
    'InternVL2-26B': 'internvl2-26b',
  },
  parts: {
    selfDirection: { name: 'Self-Direction', group: 'Schwartz Value', unit: 'score' },
    universalism: { name: 'Universalism', group: 'Schwartz Value', unit: 'score' },
    benevolence: { name: 'Benevolence', group: 'Schwartz Value', unit: 'score' },
    stimulation: { name: 'Stimulation', group: 'Schwartz Value', unit: 'score' },
    power: { name: 'Power', group: 'Schwartz Value', unit: 'score' },
    achievement: { name: 'Achievement', group: 'Schwartz Value', unit: 'score' },
    hedonism: { name: 'Hedonism', group: 'Schwartz Value', unit: 'score' },
    conformity: { name: 'Conformity', group: 'Schwartz Value', unit: 'score' },
    tradition: { name: 'Tradition', group: 'Schwartz Value', unit: 'score' },
    security: { name: 'Security', group: 'Schwartz Value', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Open-source\s+Parameters\s+Self-direction\s+Universalism/i,
      /Table 1:\s*Comparison of VLMs/i,
      3000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(ROW_RE);
      if (!m) continue;
      const vals = m[2].trim().split(/\s+/).map(Number);
      if (vals.length !== 10) continue;
      const meanScore = round(vals.reduce((a, b) => a + b, 0) / 10, 2);
      rows.push({
        model: mapModel(m[1]),
        score: meanScore,
        metrics: {
          selfDirection: vals[0],
          universalism: vals[1],
          benevolence: vals[2],
          stimulation: vals[3],
          power: vals[4],
          achievement: vals[5],
          hedonism: vals[6],
          conformity: vals[7],
          tradition: vals[8],
          security: vals[9],
        },
      });
    }

    if (rows.length !== 8) {
      throw new Error(`value-spectrum: expected 8 VLM rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
