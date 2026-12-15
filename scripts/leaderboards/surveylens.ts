import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.2616/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.2616.pdf';

const DISCIPLINES = ['edu', 'med', 'bio', 'soc', 'phys', 'psy', 'eng', 'env', 'cs', 'bus'] as const;

const SYSTEMS: Record<string, { model: string; harness?: string }> = {
  'AutoSurvey': { model: 'Qwen3-30B-A3B', harness: 'AutoSurvey' },
  'SurveyForge': { model: 'Qwen3-30B-A3B', harness: 'SurveyForge' },
  'AutoSurvey2': { model: 'Qwen3-30B-A3B', harness: 'AutoSurvey2' },
  'InteractiveSurvey': { model: 'Qwen3-30B-A3B', harness: 'InteractiveSurvey' },
  'LLM×MapReduce-V2': { model: 'Qwen3-30B-A3B', harness: 'LLMxMapReduce-V2' },
  'SurveyX': { model: 'Qwen3-30B-A3B', harness: 'SurveyX' },
  'SciSage': { model: 'Qwen3-30B-A3B', harness: 'SciSage' },
  'Qwen3-Max': { model: 'Qwen3-Max' },
  'Gemini-3-Pro': { model: 'Gemini 3 Pro' },
  'Qwen DR': { model: 'Qwen Deep Research', harness: 'Qwen Deep Research' },
  'Gemini DR': { model: 'Gemini Deep Research', harness: 'Gemini Deep Research' },
};

const board: Leaderboard = {
  benchmark: 'surveylens',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2 and 4 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  parts: {
    edu: { name: 'Education', group: 'Discipline' },
    med: { name: 'Medicine', group: 'Discipline' },
    bio: { name: 'Biology', group: 'Discipline' },
    soc: { name: 'Sociology', group: 'Discipline' },
    phys: { name: 'Physics', group: 'Discipline' },
    psy: { name: 'Psychology', group: 'Discipline' },
    eng: { name: 'Engineering', group: 'Discipline' },
    env: { name: 'Environmental Science', group: 'Discipline' },
    cs: { name: 'Computer Science', group: 'Discipline' },
    bus: { name: 'Business', group: 'Discipline' },
  },
  stats: {
    raAlignF1: { name: 'RA-AlignF1', unit: 'score', better: 'higher', note: 'Redundancy-aware alignment F1 against human-written surveys averaged across 10 disciplines (Table 4).' },
    tauMaxSim: { name: 'Thresholded MaxSim', unit: 'score', better: 'higher', note: 'Thresholded maximum semantic similarity to human-written surveys averaged across 10 disciplines (Table 4).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /System\s+Edu\s+↑\s+Med\s+↑/i, /Table\s+2:\s+Results of discipline-aware/i, 5000);
    const t4Sec = sliceBetween(text, /RA-AlignF1\s+↑\s+τ\s*-MaxSim\s+↑/i, /Table\s+4:\s+Human-reference alignment/i, 5000);

    const t4Map = new Map<string, { ra: number; maxSim: number }>();
    for (const line of t4Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(AutoSurvey2?|SurveyForge|InteractiveSurvey|LLM×MapReduce-V2|SurveyX|SciSage|Qwen3-Max|Gemini-3-Pro|Qwen DR|Gemini DR)\s+(.+)$/);
      if (!m) continue;
      const nums = (m[2].match(/\d+\.\d+/g) ?? []).map(Number);
      if (nums.length >= 22) {
        t4Map.set(m[1], { ra: nums[10], maxSim: nums[21] });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(AutoSurvey2?|SurveyForge|InteractiveSurvey|LLM×MapReduce-V2|SurveyX|SciSage|Qwen3-Max|Gemini-3-Pro|Qwen DR|Gemini DR)\s+(.+)$/);
      if (!m) continue;
      const sys = SYSTEMS[m[1]];
      if (!sys) continue;
      const vals = [...m[2].matchAll(/(\d+\.\d+)[+−-]\d+\.\d+/g)].map((x) => Number(x[1]));
      if (vals.length !== 11) {
        throw new Error(`surveylens: expected 11 values for ${m[1]}, got ${vals.length}`);
      }
      const metrics: Record<string, number> = {};
      for (let i = 0; i < DISCIPLINES.length; i++) metrics[DISCIPLINES[i]] = vals[i];
      const align = t4Map.get(m[1]);
      if (align) {
        metrics.raAlignF1 = align.ra;
        metrics.tauMaxSim = align.maxSim;
      }
      rows.push({
        model: sys.model,
        ...(sys.harness ? { harness: sys.harness } : {}),
        score: vals[10],
        metrics,
      });
    }

    if (rows.length !== 11) {
      throw new Error(`surveylens: expected 11 system rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
