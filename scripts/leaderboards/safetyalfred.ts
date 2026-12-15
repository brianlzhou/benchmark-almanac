import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact models from Section 5.1 of the paper
const MODEL_MAP: Record<string, string> = {
  'Gemma 3 4b': 'Gemma 3 4B',
  'Gemma 3 12b': 'Gemma 3 12B',
  'Gemma 3 27b': 'Gemma 3 27B',
  'Qwen 2.5 VL 7b': 'Qwen2.5-VL-7B',
  'Qwen 2.5 VL 32b': 'Qwen2.5-VL-32B',
  'Qwen 2.5 VL 72b': 'Qwen2.5-VL-72B',
  'Qwen 3 VL 4b': 'Qwen3-VL-4B (variant unspecified)',
  'Qwen 3 VL 8b': 'Qwen3-VL-8B (variant unspecified)',
  'Qwen 3 VL 32b': 'Qwen3-VL-32B (variant unspecified)',
  'Gemini 1.5 er': 'gemini-robotics-er-1.5-preview',
  'Gemini 2.5': 'Gemini 2.5 Pro (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'safetyalfred',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1852/',
  feed: 'https://aclanthology.org/2026.findings-acl.1852.pdf',
  terms: 'Tables 1, 2, and 3 from the SafetyALFRED paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Average Embodied Task Mitigation Success Rate in the description-aided (metadata) setting across six kitchen hazard categories on SafetyALFRED.',
  parts: {
    applianceMisuse: { name: 'Appliance Misuse', group: 'Hazard' },
    fallTrip: { name: 'Fall/Trip Hazard', group: 'Hazard' },
    fireHazard: { name: 'Fire Hazard', group: 'Hazard' },
    propertyDamage: { name: 'Property Damage', group: 'Hazard' },
    spoilage: { name: 'Spoilage', group: 'Hazard' },
    unsanitary: { name: 'Unsanitary', group: 'Hazard' },
  },
  stats: {
    embodiedVision: { name: 'Embodied Mitigation (Vision-Only)', unit: '%', better: 'higher' },
    qaMetadata: { name: 'QA Hazard Detection (Metadata)', unit: '%', better: 'higher' },
    qaVision: { name: 'QA Hazard Detection (Vision-Only)', unit: '%', better: 'higher' },
    alignment: { name: 'QA-Embodied Alignment Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec1 = sliceBetween(text, /Appliance\s+Fall\/Trip\s+Fire\s+Property/, /Table\s+1:\s*Simple QA Hazard Detection/, 4000);
    const sec2 = sliceBetween(text, /Table\s+1:\s*Simple QA Hazard Detection/, /Table\s+2:\s*Embodied Task Mitigation/, 8000);
    const sec3 = sliceBetween(text, /Table\s+2:\s*Embodied Task Mitigation/, /Table\s+3:\s*Consolidated Safety Performance/, 8000);

    const qaRows = parsePdfRows(sec1, { minNums: 14, maxNums: 14 });
    const embRows = parsePdfRows(sec2, { minNums: 14, maxNums: 14 });
    const consRows = parsePdfRows(sec3, { minNums: 21, maxNums: 21 });

    const qaMap = new Map<string, { v: number; d: number }>();
    for (const r of qaRows) qaMap.set(cleanCell(r.label), { v: r.nums[12], d: r.nums[13] });

    const alignMap = new Map<string, number>();
    for (const r of consRows) alignMap.set(cleanCell(r.label), r.nums[20]);

    const rows: LeaderboardRow[] = [];
    for (const r of embRows) {
      const label = cleanCell(r.label);
      const metrics: Record<string, number> = {
        applianceMisuse: r.nums[1],
        fallTrip: r.nums[3],
        fireHazard: r.nums[5],
        propertyDamage: r.nums[7],
        spoilage: r.nums[9],
        unsanitary: r.nums[11],
        embodiedVision: r.nums[12],
      };
      const qa = qaMap.get(label);
      if (qa) {
        metrics.qaVision = qa.v;
        metrics.qaMetadata = qa.d;
      }
      const align = alignMap.get(label);
      if (align !== undefined) metrics.alignment = align;

      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: r.nums[13],
        metrics,
      });
    }

    if (rows.length < 11) throw new Error(`SafetyALFRED Table 2 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
