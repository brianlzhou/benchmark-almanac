// ClinicBench evaluates clinical LLMs across 17 datasets spanning clinical reasoning, generation, and understanding.
// Reads clinicbench_result.json from the official Hugging Face Space and computes the Space's exact Avg Score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/fenglinliu/medical_llm_leaderboard';
const FEED = `${SPACE}/raw/main/clinicbench_result.json`;

const DEFAULT_BENCH: [string, string, string][] = [
  ['MedQA', 'medqa', 'MedQA'],
  ['MedMCQA', 'medmcqa', 'MedMCQA'],
  ['MMLU-Medicine', 'mmluMedicine', 'MMLU-Medicine'],
  ['PubMedQA', 'pubmedqa', 'PubMedQA'],
  ['Referral QA', 'referralQa', 'Referral QA'],
  ['Treat Recom.', 'treatRecom', 'Treatment Recommendation'],
  ['MIMIC', 'mimic', 'MIMIC'],
  ['IU-Xray', 'iuXray', 'IU-Xray'],
  ['Hospitaliz. Summari.', 'hospSumm', 'Hospitalization Summarization'],
  ['Patient Education', 'patientEdu', 'Patient Education'],
  ['BC5', 'bc5', 'BC5'],
  ['NCBI', 'ncbi', 'NCBI'],
  ['DDI', 'ddi', 'DDI'],
  ['GAD', 'gad', 'GAD'],
  ['HoC', 'hoc', 'HoC'],
  ['Pharma. QA', 'pharmaQa', 'Pharmacology QA'],
  ['Drug Inter.', 'drugInter', 'Drug Interaction'],
];

interface Entry {
  META: {
    Method: string[];
    Parameters?: string;
    OpenSource?: string;
    Verified?: string;
    SOTA?: string;
  };
  [bench: string]: { Overall?: number } | Entry['META'];
}

interface Payload {
  time?: string;
  results: Record<string, Entry>;
}

const board: Leaderboard = {
  benchmark: 'clinicbench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space results file, permitted for automated reading under Hugging Face robots.txt.',
  verified: 'verified by the ClinicBench authors',
  parts: Object.fromEntries(DEFAULT_BENCH.map(([, key, name]) => [key, { name, group: 'Dataset' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const [keyName, item] of Object.entries(data.results)) {
      if (item.META?.SOTA === 'Yes' || /Task-specific SOTA/i.test(keyName)) continue;
      const rawModel = (item.META?.Method?.[0] ?? keyName).trim();
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [col, mKey] of DEFAULT_BENCH) {
        const entry = item[col] as { Overall?: number } | undefined;
        const v = entry?.Overall;
        if (typeof v === 'number' && Number.isFinite(v)) {
          vals.push(v);
          metrics[mKey] = v;
        }
      }
      if (vals.length !== DEFAULT_BENCH.length) continue;
      const avg = round(vals.reduce((a, b) => a + b, 0) / vals.length, 1);
      const paramStr = item.META?.Parameters?.replace(/B$/i, '').trim();
      const params = paramStr ? Number(paramStr) : undefined;
      rows.push({
        model: guardSnapshot(rawModel),
        score: avg,
        params: params && Number.isFinite(params) ? params : undefined,
        open: item.META?.OpenSource ? item.META.OpenSource === 'Yes' : undefined,
        verified: item.META?.Verified ? item.META.Verified === 'Yes' : undefined,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`ClinicBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
