// WMT25 Terminology Translation Task evaluates sentence-level and document-level translation with supplied glossaries.
// Table 2 reports Track 1 (sentence-level IT documentation across En-Es, En-De, En-Ru) ChrF, terminology accuracy (%),
// and consistency (%). Average Proper terminology accuracy is the headline score, with per-language accuracies in parts
// and Proper ChrF and Consistency in stats.
// Only the organizer baseline and team submissions whose single underlying model is named in Section 5 are imported.
// Multi-model ensembles, pipelines, uncertain models, and single-language entries are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.wmt-1.30.pdf';

const SYSTEMS: Record<string, { model: string; submitter?: string; setting?: string }> = {
  'GPT-4.1-nano■': { model: 'GPT-4.1-nano', setting: 'Organizer baseline' },
  TiUTermV1: { model: 'XGLM-7.5B', submitter: 'ISMT-TiU', setting: '12-shot ICL' },
  TiUTermV0: { model: 'Llama-3-8B', submitter: 'ISMT-TiU', setting: '10-shot ICL' },
  salamandrata: { model: 'Salamandra-7B', submitter: 'Barcelona Supercomputing Center', setting: 'GRPO' },
  tower: { model: 'Llama-2-7B', submitter: 'Barcelona Supercomputing Center', setting: 'Tower GRPO' },
  CommandAWMT: { model: 'Command A', submitter: 'Cohere', setting: 'CommandA-WMT post-trained' },
  BIT: { model: 'Qwen3-8B', submitter: 'BIT', setting: 'PPO' },
  laniqo: { model: 'EuroLLM-9B-Instruct', submitter: 'Laniqo', setting: 'LoRA and Pareto-Optimal Decoding' },
  CurTermNLLB: { model: 'NLLB-200M', submitter: 'CurTermNLLB', setting: 'LoRA' },
};

const board: Leaderboard = {
  benchmark: 'wmt25-terminology',
  static: 'paper',
  url: 'https://aclanthology.org/2025.wmt-1.30/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.wmt-1.30/.',
  aliases: {
    'GPT-4.1-nano': 'gpt-4-1-nano',
    'Llama-3-8B': 'llama-3-8b',
    'Llama-2-7B': 'llama-2-7b',
    'Command A': 'cohere-command-a',
  },
  parts: {
    en_es: { name: 'English to Spanish', unit: '%', better: 'higher' },
    en_de: { name: 'English to German', unit: '%', better: 'higher' },
    en_ru: { name: 'English to Russian', unit: '%', better: 'higher' },
  },
  stats: {
    proper_chrf: { name: 'Proper ChrF', unit: 'score', better: 'higher' },
    proper_cons: { name: 'Proper Consistency', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2: Main results for Track 1')[0]?.split('\f').at(-1);
    if (!section || !section.includes('GPT-4.1-nano') || !section.includes('CommandAWMT')) {
      throw new Error('Missing Table 2 in WMT25 Terminology paper');
    }

    const rows: LeaderboardRow[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*([A-Za-z0-9.\-■]+)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)/);
      if (!m || !SYSTEMS[m[1]]) continue;
      const info = SYSTEMS[m[1]];
      const nums = m[2].trim().split(/\s+/).map(Number);
      // Columns 0..3: Proper ChrF (Avg, Es, De, Ru). 4..7: Proper Acc (Avg, Es, De, Ru). 8..11: Proper Cons (Avg, Es, De, Ru).
      rows.push({
        model: info.model,
        ...(info.submitter ? { submitter: info.submitter } : {}),
        ...(info.setting ? { setting: info.setting } : {}),
        score: nums[4],
        metrics: {
          en_es: nums[5],
          en_de: nums[6],
          en_ru: nums[7],
          proper_chrf: nums[0],
          proper_cons: nums[8],
        },
      });
    }
    return checked(rows, 9);
  },
};

export default board;
