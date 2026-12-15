// PhysAssistBench evaluates interactive doctor-patient-EHR clinical assistance across 1,296 physician-validated turns
// (324 four-turn sessions) in English and Chinese. Table 2 reports mean rubric score (mRS %), Pass@Turn, and
// Pass@Session at thresholds 0.60 and 0.75 for 14 LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.954.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (/^Claude-Opus-4\.7$/i.test(s)) return { model: 'Claude Opus 4.7' };
  if (/^GPT-5\.4-high$/i.test(s)) return { model: 'GPT-5.4', setting: 'High' };
  if (/^Gemini-3\.1-Pro$/i.test(s)) return { model: 'Gemini 3.1 Pro' };
  if (/^Seed-1\.8$/i.test(s)) return { model: 'Doubao-Seed-1.8' };
  if (/^Kimi-K2\.6$/i.test(s)) return { model: 'Kimi K2.6' };
  if (/^DS-V4-Pro$/i.test(s)) return { model: 'DeepSeek-V4-Pro' };
  if (/^DS-V4-Flash$/i.test(s)) return { model: 'DeepSeek-V4-Flash' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'physassistbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.954/',
  feed: FEED,
  terms: 'Table 2 from the PhysAssistBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 2 reports English and Chinese mean rubric scores (mRS %) separately across all 14 models, so the headline is their unweighted mean.',
  parts: {
    english: { name: 'English mRS', unit: '%' },
    chinese: { name: 'Chinese mRS', unit: '%' },
  },
  stats: {
    englishPassTurn60: { name: 'English Pass@Turn (0.60)', unit: '%', better: 'higher' },
    englishPassTurn75: { name: 'English Pass@Turn (0.75)', unit: '%', better: 'higher' },
    englishPassSession60: { name: 'English Pass@Session (0.60)', unit: '%', better: 'higher' },
    englishPassSession75: { name: 'English Pass@Session (0.75)', unit: '%', better: 'higher' },
    chinesePassTurn60: { name: 'Chinese Pass@Turn (0.60)', unit: '%', better: 'higher' },
    chinesePassTurn75: { name: 'Chinese Pass@Turn (0.75)', unit: '%', better: 'higher' },
    chinesePassSession60: { name: 'Chinese Pass@Session (0.60)', unit: '%', better: 'higher' },
    chinesePassSession75: { name: 'Chinese Pass@Session (0.75)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /English\s+Chinese\s*\n\s*Model/,
      /Table 2:\s*Performance on P/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^([A-Za-z][A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)$/);
      if (!m) continue;
      const { model, setting } = mapModel(m[1]);
      const v = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((v[0] + v[5]) / 2, 2),
        metrics: {
          english: v[0],
          chinese: v[5],
          englishPassTurn60: v[1],
          englishPassTurn75: v[2],
          englishPassSession60: v[3],
          englishPassSession75: v[4],
          chinesePassTurn60: v[6],
          chinesePassTurn75: v[7],
          chinesePassSession60: v[8],
          chinesePassSession75: v[9],
        },
      });
    }
    if (rows.length < 14) throw new Error(`physassistbench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
