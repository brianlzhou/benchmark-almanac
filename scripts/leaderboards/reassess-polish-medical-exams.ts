import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact model names from Section 6 (Experiment setup)
const MODEL_MAP: Record<string, string> = {
  'Bielik-4.5B': 'Bielik-4.5B-v3.0-Instruct',
  'Bielik-11B': 'Bielik-11B-v3-Instruct',
  'LLaMA3-8B': 'Llama-3-8B-Instruct',
  'LLaMA3.3-70B': 'Llama-3.3-70B-Instruct',
  'Gemma-3-12B': 'Gemma-3-12B-IT',
  'Gemma-3-27B': 'Gemma-3-27B-IT',
};

const board: Leaderboard = {
  benchmark: 'reassess-polish-medical-exams',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2394/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.2394.pdf',
  terms: 'Tables 4, 5, and 11 from the Reassess-Polish-Medical-Exams paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean accuracy (%) across all seven Polish and English medical licensing exams (LEK, LDEK, PES, PESDL, PESF, LEK-ENG, and LDEK-ENG) under the proposed bias-mitigated methodology (OM) from Table 11.',
  parts: {
    lek: { name: 'LEK (Polish)', group: 'Exam' },
    ldek: { name: 'LDEK (Polish)', group: 'Exam' },
    pes: { name: 'PES (Polish)', group: 'Exam' },
    pesdl: { name: 'PESDL (Polish)', group: 'Exam' },
    pesf: { name: 'PESF (Polish)', group: 'Exam' },
    lekEng: { name: 'LEK-ENG (English)', group: 'Exam' },
    ldekEng: { name: 'LDEK-ENG (English)', group: 'Exam' },
  },
  stats: {
    pmAvg: { name: 'Previous MCQA Protocol (PM) Avg', unit: '%', better: 'higher', note: 'Mean accuracy across all seven exams under the previous MCQA protocol from Table 11.' },
    modifiedAvg: { name: 'Modified Shortcut-Free Avg', unit: '%', better: 'higher', note: 'Average accuracy on redesigned shortcut-free modified questions from Table 5.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t11 = sliceBetween(text, /Table\s+10:[\s\S]*?Exam Performance \(%\)/, /Table\s+11:\s*Model evaluation results/, 6000);
    const t5 = sliceBetween(text, /Bielik-4\.5B\s+\d+\.\d+\s+\d+\.\d+\s+[+-]\d+\.\d+/, /Table\s+5:\s*Average model performance on modified/, 5000);

    // Table 5 sits in the right column alongside Table 4
    const modMap = new Map<string, number>();
    for (const line of t5.split(/\r?\n/)) {
      const col = line.length > 58 ? line.slice(56) : line;
      const m = col.match(/^\s*([A-Za-z][A-Za-z0-9.-]+)\s+(\d+\.\d+)\s+\d+\.\d+\s+[+-]\d+\.\d+\s+[+-]\d+\.\d+\s*$/);
      if (!m) continue;
      let key = cleanCell(m[1]);
      if (key === 'Qwen3.5-35B') key = 'Qwen3.5-35B-A3B';
      if (key === 'Qwen3.5-122B') key = 'Qwen3.5-122B-A10B';
      modMap.set(key, Number(m[2]));
    }

    const out: LeaderboardRow[] = [];
    for (const line of t11.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.-]+)\s+((?:\d+\.\d+\s+){13}\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const n = m[2].trim().split(/\s+/).map(Number);
      const om = [n[0], n[2], n[4], n[6], n[8], n[10], n[12]];
      const pm = [n[1], n[3], n[5], n[7], n[9], n[11], n[13]];
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      const metrics: Record<string, number> = {
        lek: om[0],
        ldek: om[1],
        pes: om[2],
        pesdl: om[3],
        pesf: om[4],
        lekEng: om[5],
        ldekEng: om[6],
        pmAvg: round(mean(pm), 2),
      };
      const mod = modMap.get(raw);
      if (mod !== undefined) metrics.modifiedAvg = mod;
      out.push({
        model,
        score: round(mean(om), 2),
        metrics,
      });
    }
    if (out.length !== 21) throw new Error(`reassess-polish-medical-exams: expected 21 rows, got ${out.length}`);
    return out;
  },
};

export default board;
