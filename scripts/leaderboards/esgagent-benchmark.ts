// ESGAgent Benchmark evaluates sustainable finance reasoning over 310 corporate sustainability reports.
// Table 3 reports Level 1, Level 2, and Total accuracy (%) across 246 verified QA tasks for 20 LLMs and ESGAgent.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.621.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^GPT-o3$/i.test(s)) return 'o3';
  if (/^Gemini-3\.1-pro$/i.test(s)) return 'Gemini 3.1 Pro';
  if (/^Gemini-3\.1-flash\s+lite$/i.test(s)) return 'Gemini 3.1 Flash-Lite';
  if (/^Gemini-3-pro$/i.test(s)) return 'Gemini 3 Pro';
  if (/^Gemini-3-flash$/i.test(s)) return 'Gemini 3 Flash';
  if (/^Deepseek-r1$/i.test(s)) return guardSnapshot('DeepSeek-R1');
  if (/^Deepseek-v3$/i.test(s)) return guardSnapshot('DeepSeek-V3');
  if (/^Claude-opus-4\.6$/i.test(s)) return 'Claude Opus 4.6';
  if (/^Claude-sonnet-4\.6$/i.test(s)) return 'Claude Sonnet 4.6';
  if (/^Claude-opus-4\.5$/i.test(s)) return 'Claude Opus 4.5';
  if (/^Claude-sonnet-4\.5$/i.test(s)) return 'Claude Sonnet 4.5';
  if (/^Claude-haiku-4\.5$/i.test(s)) return 'Claude Haiku 4.5';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'esgagent-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.621/',
  feed: FEED,
  terms: 'Table 3 from the ESGAgent EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  parts: {
    level1: { name: 'Level 1 QA', unit: '%' },
    level2: { name: 'Level 2 QA', unit: '%' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Models \/ Agents\s+Total Acc \(%\)/,
      /Table 3:\s*Benchmarking model performance on Levels 1 & 2\./,
      8000,
    );
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 100).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9 ._-]+?)\s+(\d{2,3})\s+(\d+\.\d+)\s+(\d{2,3})\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^-?w\/o-/i.test(rawName)) continue;
      rows.push({
        model: mapModel(rawName),
        score: Number(m[6]),
        metrics: {
          level1: Number(m[3]),
          level2: Number(m[5]),
        },
      });
    }
    if (rows.length < 20) throw new Error(`esgagent-benchmark: expected >= 20 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
