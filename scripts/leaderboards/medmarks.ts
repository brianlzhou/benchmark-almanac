// Medmarks (MedARC and Sophont, arXiv:2605.01417): open-source medical LLM evaluation suite spanning 30 benchmarks.
// Reads the live leaderboard_data.csv and models.json from medmarks.ai. Headline score is pairwise win rate (%) on the
// verifiable subset, with open-ended win rate (%) and individual verifiable sub-benchmarks stored in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const URL = 'https://medmarks.ai/';
const CSV_FEED = 'https://medmarks.ai/leaderboard_data.csv';
const MODELS_FEED = 'https://medmarks.ai/models.json';

interface ModelMeta {
  name: string;
  base_model?: string;
  params?: number | null;
  open_weights?: boolean;
}

const VERIFIABLE_PARTS: [string, string][] = [
  ['careqa_en', 'CareQA'],
  ['head_qa_v2', 'HEAD-QA v2'],
  ['longhealth-task1', 'LongHealth Task 1'],
  ['longhealth-task2', 'LongHealth Task 2'],
  ['m_arc', 'M-ARC'],
  ['med_halt-reasoning_fct', 'Med-HALT FCT'],
  ['med_halt-reasoning_nota', 'Med-HALT NOTA'],
  ['med_mcqa', 'MedMCQA'],
  ['medbullets-op4', 'MedBullets 4-opt'],
  ['medbullets-op5', 'MedBullets 5-opt'],
  ['medcalc_bench', 'MedCalc-Bench'],
  ['medconceptsqa_sample-easy', 'MedConceptsQA Easy'],
  ['medconceptsqa_sample-medium', 'MedConceptsQA Medium'],
  ['medconceptsqa_sample-hard', 'MedConceptsQA Hard'],
  ['medhallu-easy', 'MedHallu Easy'],
  ['medhallu-medium', 'MedHallu Medium'],
  ['medhallu-hard', 'MedHallu Hard'],
  ['medqa', 'MedQA'],
  ['medxpertqa-reasoning', 'MedXpertQA Reasoning'],
  ['medxpertqa-understanding', 'MedXpertQA Understanding'],
  ['metamedqa', 'MetaMedQA'],
  ['mmlu_pro_health', 'MMLU-Pro Health'],
  ['pubhealthbench_reviewed', 'PubHealthBench'],
  ['pubmedqa', 'PubMedQA'],
  ['sctpublic', 'SCT Public'],
  ['supergpqa_medicine-easy', 'SuperGPQA Medicine Easy'],
  ['supergpqa_medicine-hard', 'SuperGPQA Medicine Hard'],
];

const r2 = (v: number) => Math.round(v * 100) / 100;
const camel = (s: string) => s.replace(/[-_]+([a-z0-9])/gi, (_, c: string) => c.toUpperCase());

const parts: NonNullable<Leaderboard['parts']> = {
  openEndedWinRate: 'Open-ended win rate',
  medrbenchFreeTurn: { name: 'MedRBench FT', group: 'Open-ended', unit: '%', better: 'higher' },
  ...Object.fromEntries(VERIFIABLE_PARTS.map(([col, label]) => [camel(col), label])),
};

const board: Leaderboard = {
  benchmark: 'medmarks',
  url: URL,
  feed: CSV_FEED,
  terms: 'Public open-source leaderboard data published by MedARC on medmarks.ai under MIT license.',
  aliases: {
    'Jamba2 Mini 52B': 'jamba2-mini',
    'Llama 3.1 8B Instruct': 'llama-3-1-8b',
    'MedGemma 4B 1.5': 'medgemma-1-5-4b',
    'Ministral 3 14B Instruct': 'ministral-3-14b',
    'Mistral Small 4 119B': 'mistral-small-4',
    'Nemotron 3 Super 120B-A12B': 'nemotron-3-super',
    'Nemotron 3.5 Super VL 120B-A12B': 'nemotron-3-5-super-vl',
    'Nemotron Nano V3 30B-A3B': 'nemotron-3-nano-30b-a3b',
    'Qwen2.5 32B Instruct': 'qwen2-5-32b',
  },
  parts,
  async fetch(): Promise<LeaderboardRow[]> {
    const [csvText, modelsText] = await Promise.all([fetchText(CSV_FEED), fetchText(MODELS_FEED)]);
    const recs = parseCsv(csvText);
    const meta = JSON.parse(modelsText) as Record<string, ModelMeta>;

    const openEndedById = new Map<string, number>();
    const freeTurnById = new Map<string, number>();
    for (const r of recs) {
      if (r.subset !== 'open-ended') continue;
      const wr = Number(r.win_rate);
      if (r.model_id && Number.isFinite(wr)) openEndedById.set(r.model_id, r2(wr * 100));
      const raw = r['medrbench-free_turn']?.trim();
      if (!r.model_id || !raw) continue;
      const fraction = Number(raw);
      if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1 || freeTurnById.has(r.model_id)) {
        throw new Error('Invalid or repeated MedRBench FT configuration');
      }
      // Medmarks shows the component as a percentage. Keep the source precision until sync.
      freeTurnById.set(r.model_id, fraction * 100);
    }

    const rows: LeaderboardRow[] = [];
    const matchedFreeTurn = new Set<string>();
    for (const r of recs) {
      if (r.subset !== 'verifiable') continue;
      const id = r.model_id?.trim();
      const wr = Number(r.win_rate);
      if (!id || !Number.isFinite(wr)) continue;
      const info = meta[id];
      const rawName = info?.name?.trim() || id;
      const base = info?.base_model?.trim();

      // Extract parenthesized effort / quantization setting when distinct from base_model
      let model = base || rawName;
      let setting: string | undefined;
      if (base && rawName.startsWith(base) && rawName.length > base.length) {
        const tail = rawName.slice(base.length).trim().replace(/^\((.*)\)$/, '$1').trim();
        if (tail) setting = tail;
      } else {
        const m = rawName.match(/^(.+?)\s*\(([^)]+)\)$/);
        if (m) {
          model = m[1].trim();
          setting = m[2].trim();
        }
      }

      const metrics: Record<string, number> = {};
      const oe = openEndedById.get(id);
      if (oe !== undefined) metrics.openEndedWinRate = oe;
      const freeTurn = freeTurnById.get(id);
      if (freeTurn !== undefined) {
        if (matchedFreeTurn.has(id)) throw new Error('Ambiguous MedRBench FT configuration');
        metrics.medrbenchFreeTurn = freeTurn;
        matchedFreeTurn.add(id);
      }
      for (const [col] of VERIFIABLE_PARTS) {
        const val = Number(r[col]);
        if (r[col] !== '' && Number.isFinite(val)) metrics[camel(col)] = r2(val * 100);
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r2(wr * 100),
        ...(typeof info?.open_weights === 'boolean' ? { open: info.open_weights } : {}),
        ...(typeof info?.params === 'number' && info.params > 0 ? { params: info.params } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    if (matchedFreeTurn.size !== freeTurnById.size) throw new Error('Unmatched MedRBench FT configuration');
    if (rows.length < 50) throw new Error(`Expected at least 50 Medmarks rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
