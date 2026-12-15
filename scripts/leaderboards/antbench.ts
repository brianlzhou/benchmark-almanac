import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

function normalizeModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (/^Qwen3-(8B|14B|32B)-thinking$/i.test(s)) {
    return { model: s.replace(/-thinking$/i, ''), setting: 'thinking' };
  }
  if (/^Qwen3-(8B|14B|32B)$/i.test(s)) {
    return { model: s, setting: 'non-thinking' };
  }
  if (/^Llama3\.1-8B-Instruct$/i.test(s)) return { model: 'Llama-3.1-8B-Instruct' };
  if (/^Gemma-3-12b-it$/i.test(s)) return { model: 'Gemma-3-12B-IT' };
  if (/^Gemma-3-27b-it$/i.test(s)) return { model: 'Gemma-3-27B-IT' };
  if (/^DeepSeek-v3\.1$/i.test(s)) return { model: 'DeepSeek-V3.1' };
  if (/^DeepSeek-r1$/i.test(s)) return { model: 'DeepSeek-R1 (snapshot unspecified)' };
  if (/^Gemini-2\.5-pro$/i.test(s)) return { model: 'Gemini 2.5 Pro (snapshot unspecified)' };
  if (/^gemini-3-pro-preview$/i.test(s)) return { model: 'Gemini 3 Pro' };
  if (/^qwen3\.5-plus$/i.test(s)) return { model: 'Qwen3.5-Plus' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'antbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1039/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1039.pdf',
  terms: 'Tables 2 and 12 from the AnTBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean of Task 1 Anomaly Perception Overall EM (%) and Task 2 Anomaly Detection Overall F1@Anomaly (%) from Tables 2 and 12.',
  harnesses: 'system',
  parts: {
    perception: { name: 'Task 1: Anomaly Perception (EM)', group: 'Task' },
    detection: { name: 'Task 2: Anomaly Detection (F1@Anomaly)', group: 'Task' },
  },
  stats: {
    percCalc: { name: 'Perception: Calculation Error', unit: '%', better: 'higher' },
    percKnowl: { name: 'Perception: Knowledge Conflict', unit: '%', better: 'higher' },
    percLog: { name: 'Perception: Logical Conflict', unit: '%', better: 'higher' },
    percHeader: { name: 'Perception: Header Mismatch', unit: '%', better: 'higher' },
    percDup: { name: 'Perception: Duplication Error', unit: '%', better: 'higher' },
    detCalc: { name: 'Detection: Calculation Error', unit: '%', better: 'higher' },
    detKnowl: { name: 'Detection: Knowledge Conflict', unit: '%', better: 'higher' },
    detLog: { name: 'Detection: Logical Conflict', unit: '%', better: 'higher' },
    detHeader: { name: 'Detection: Header Mismatch', unit: '%', better: 'higher' },
    detDup: { name: 'Detection: Duplication Error', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t2 = sliceBetween(text, /Task1:\s*Anomaly Perception \(EM\)/, /Table\s+2:\s*Results on AnTBench/, 7000);
    const out: LeaderboardRow[] = [];
    let multiPath = false;
    for (const line of t2.split(/\r?\n/)) {
      if (/Models with Multi-Path Thinker/i.test(line)) {
        multiPath = true;
        continue;
      }
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.+-]*)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/);
      if (!m) continue;
      const spec = normalizeModel(m[1]);
      const n = m[2].trim().split(/\s+/).map(Number);
      const perception = n[5];
      const detection = n[11];
      out.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        ...(multiPath ? { harness: 'Multi-Path Thinker' } : {}),
        score: round((perception + detection) / 2, 2),
        metrics: {
          perception,
          detection,
          percCalc: n[0],
          percKnowl: n[1],
          percLog: n[2],
          percHeader: n[3],
          percDup: n[4],
          detCalc: n[6],
          detKnowl: n[7],
          detLog: n[8],
          detHeader: n[9],
          detDup: n[10],
        },
      });
    }

    // Table 12: additional frontier models evaluated on both tasks
    const t12 = sliceBetween(text, /Model Name\s+Perception\s+Detection/, /Table\s+12:\s*Performance of recent frontier/, 1500);
    for (const r of parsePdfRows(t12, { minNums: 2, maxNums: 2, maxLineWidth: 60 })) {
      const spec = normalizeModel(r.label);
      const [perception, detection] = r.nums;
      out.push({
        model: spec.model,
        score: round((perception + detection) / 2, 2),
        metrics: { perception, detection },
      });
    }

    if (out.length !== 22) throw new Error(`antbench: expected 22 rows, got ${out.length}`);
    return out;
  },
};

export default board;
