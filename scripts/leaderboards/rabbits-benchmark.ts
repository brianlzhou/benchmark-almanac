// RABBITS (AIM-Harvard): Robust Assessment of Biomedical Benchmarks Involving drug Term Substitutions.
// Reads data/csv/models_data.csv from the official Hugging Face Space. Headline is Average G2B Accuracy (%)
// across MedMCQA G2B and MedQA G2B, matching the Space's default leaderboard sort.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/AIM-Harvard/RABBITS-Leaderboard';
const FEED = 'https://huggingface.co/spaces/AIM-Harvard/RABBITS-Leaderboard/raw/main/data/csv/models_data.csv';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const num = (v: string | undefined): number | undefined => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined;
};

const board: Leaderboard = {
  benchmark: 'rabbits-benchmark',
  url: PAGE,
  feed: FEED,
  terms: 'Public CSV hosted in the official AIM-Harvard/RABBITS-Leaderboard Hugging Face Space.',
  headline: 'Average generic-to-brand (G2B) accuracy (%) across MedMCQA and MedQA, matching the default ranking on the RABBITS leaderboard.',
  aliases: {
    'CohereForAI/c4ai-command-r-plus': 'command-r-plus',
    'meta-llama/Llama-2-70B-hf': 'llama-2-70b',
    'meta-llama/Llama-2-7b-hf': 'llama-2-7b',
    'mistralai/Mixtral-8x22B-v0.1': 'mixtral-8x22b',
  },
  parts: {
    medmcqaG2b: { name: 'MedMCQA G2B', group: 'Task' },
    medqaG2b: { name: 'MedQA G2B', group: 'Task' },
    drugMatchQa: { name: 'DrugMatchQA', group: 'Task' },
  },
  stats: {
    originalAcc: { name: 'Average original accuracy', unit: '%', better: 'higher' },
    g2bDiff: { name: 'Average G2B accuracy drop', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    if (csv.length < 15) throw new Error(`RABBITS models_data.csv has too few rows: ${csv.length}`);
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const cell = (r['Model'] ?? '').trim();
      const hrefMatch = cell.match(/href="https?:\/\/huggingface\.co\/([^"]+)"/i);
      const textMatch = cell.replace(/<[^>]+>/g, '').trim();
      const rawName = (hrefMatch ? hrefMatch[1] : textMatch).trim();
      const medmcqaG2b = num(r['medmcqa_g2b']);
      const medqaG2b = num(r['medqa_4options_g2b']);
      if (!rawName || medmcqaG2b === undefined || medqaG2b === undefined) continue;
      const bare = rawName.includes('/') ? rawName.slice(rawName.indexOf('/') + 1) : rawName;
      const model = UNDATED_FAMILY.test(bare) ? `${rawName} (snapshot unspecified)` : rawName;
      const score = Math.round(((medmcqaG2b + medqaG2b) / 2) * 100) / 100;
      const metrics: Record<string, number> = { medmcqaG2b, medqaG2b };
      const drugMatchQa = num(r['b4bqa']);
      if (drugMatchQa !== undefined) metrics.drugMatchQa = drugMatchQa;
      const orig1 = num(r['medmcqa_orig_filtered']);
      const orig2 = num(r['medqa_4options_orig_filtered']);
      if (orig1 !== undefined && orig2 !== undefined) {
        metrics.originalAcc = Math.round(((orig1 + orig2) / 2) * 100) / 100;
      }
      const d1 = num(r['medmcqa_diff']);
      const d2 = num(r['medqa_diff']);
      if (d1 !== undefined && d2 !== undefined) {
        metrics.g2bDiff = Math.round(((d1 + d2) / 2) * 100) / 100;
      }
      rows.push({ model, score, metrics });
    }
    if (rows.length < 15) throw new Error(`RABBITS returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
