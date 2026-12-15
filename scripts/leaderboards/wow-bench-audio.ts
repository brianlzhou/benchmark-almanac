import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1562.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.20976';

function parseWowMetrics(nums: number[]): { score: number; metrics: Record<string, number> } {
  const [
    species,
    vocalization,
    both,
    perceptionAll,
    remember,
    understand,
    applyFreq,
    applyDur,
    analyzeAcoustics,
    analyzeVoc,
    nonDistractor,
    distractor,
    cognitionAll,
    total,
  ] = nums;
  return {
    score: total,
    metrics: {
      perception: perceptionAll,
      cognition: cognitionAll,
      species,
      vocalization,
      both,
      remember,
      understand,
      apply_freq: applyFreq,
      apply_dur: applyDur,
      analyze_acoustics: analyzeAcoustics,
      analyze_vocalization: analyzeVoc,
      non_distractor: nonDistractor,
      distractor,
    },
  };
}

export default {
  benchmark: 'wow-bench-audio',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from WoW-Bench (ACL 2026 Findings, 2026.findings-acl.1562, Tables 2 and 6), licensed under CC BY 4.0.',
  parts: {
    perception: { name: 'Perception Overall', group: 'Split', unit: '%' },
    cognition: { name: 'Cognition Overall', group: 'Split', unit: '%' },
    species: { name: 'Species', group: 'Perception', unit: '%' },
    vocalization: { name: 'Vocalization', group: 'Perception', unit: '%' },
    both: { name: 'Species and Vocalization', group: 'Perception', unit: '%' },
    remember: { name: 'Remember', group: 'Cognition', unit: '%' },
    understand: { name: 'Understand', group: 'Cognition', unit: '%' },
    apply_freq: { name: 'Apply-Frequency', group: 'Cognition', unit: '%' },
    apply_dur: { name: 'Apply-Duration', group: 'Cognition', unit: '%' },
    analyze_acoustics: { name: 'Analyze-Acoustics', group: 'Cognition', unit: '%' },
    analyze_vocalization: { name: 'Analyze-Vocalization', group: 'Cognition', unit: '%' },
    non_distractor: { name: 'Non-Distractor', group: 'Control', unit: '%' },
    distractor: { name: 'Distractor', group: 'Control', unit: '%' },
  },
  aliases: {
    'Qwen2-Audio-Instruct': 'qwen2-audio-7b-instruct',
    'Qwen2.5-Omni': 'qwen2-5-omni-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(
      text,
      /Model\s+Params[\s\S]{0,120}Total\s+MMAU/i,
      /Table 2:\s*Evaluation results on the WoW-Bench/i,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(?:-|–|(\d+(?:\.\d+)?)B)\s+((?:\d+(?:\.\d+)?\s+){13}\d+(?:\.\d+)?)\s+(?:–|-|\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1].replace(/\s*\(\d{4}[a-z]?\)\s*$/, ''));
      if (/^Random$/i.test(rawName)) continue;
      const params = m[2] ? Number(m[2]) : undefined;
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 14) continue;
      const { score, metrics } = parseWowMetrics(nums);
      rows.push({
        model: guardSnapshot(rawName),
        ...(params !== undefined ? { params } : {}),
        score,
        metrics,
      });
    }

    const sec6 = sliceBetween(
      text,
      /GPT-4o-Audio\s+\d+\.\d+/i,
      /Table 6:\s*Evaluation result of Gemini 2\.5 Flash and GPT-4o-Audio/i,
      1000,
    );
    for (const line of sec6.split(/\r?\n/)) {
      const m = line.match(/^\s*(GPT-4o-Audio)\s+((?:\d+(?:\.\d+)?\s+){13}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const { score, metrics } = parseWowMetrics(nums);
      rows.push({
        model: 'gpt-4o-audio-preview',
        score,
        metrics,
      });
    }

    if (rows.length !== 15) throw new Error(`wow-bench-audio: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
