// PLABA Abstract Adaptation 2023 evaluates plain-language rewriting of biomedical abstracts for patients, scored by SARI.
// Reads Table 1 (SARI, SARI-hf, BLEU, ROUGE) from the official NCBI E-utilities PMC JATS XML for PMC12443230, keeping
// team submissions whose underlying models are explicitly identified in Table 5 (BeeManc, BoschAI, MasonNLP, and PT3M).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12443230/';
const FEED = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=12443230&retmode=xml';

const SUBMISSIONS: Record<string, { model: string; submitter: string; setting: string }> = {
  BeeManc_1: { model: 'BART-large', submitter: 'BeeManc', setting: 'BeeManc_1, control tokens' },
  BeeManc_2: { model: 'T5', submitter: 'BeeManc', setting: 'BeeManc_2' },
  BeeManc_3: { model: 'SciT5', submitter: 'BeeManc', setting: 'BeeManc_3' },
  BoschAI_1: {
    model: 'LLaMA-13B',
    submitter: 'BoschAI',
    setting: 'BoschAI_1, token-based weight losses with ChatGPT selection',
  },
  BoschAI_2: { model: 'LLaMA-13B', submitter: 'BoschAI', setting: 'BoschAI_2, token-based weight losses' },
  BoschAI_3: { model: 'ChatGPT', submitter: 'BoschAI', setting: 'BoschAI_3, zero-shot sentence-by-sentence' },
  MasonNLP_1: {
    model: 'GPT-4 (snapshot unspecified)',
    submitter: 'MasonNLP',
    setting: 'MasonNLP_1, one-shot instruction tuning',
  },
  MasonNLP_2: { model: 'GPT-3.5', submitter: 'MasonNLP', setting: 'MasonNLP_2, instruction-tuned' },
  MasonNLP_3: { model: 'LLaMA-13B-Chat', submitter: 'MasonNLP', setting: 'MasonNLP_3, fine-tuned' },
  PT3M_1: { model: 'BioBART-v2', submitter: 'PT3M', setting: 'PT3M_1, zero-shot' },
};

const board: Leaderboard = {
  benchmark: 'plaba-abstract-adaptation-2023',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Open-access PubMed Central article PMC12443230 via NCBI E-utilities at https://pmc.ncbi.nlm.nih.gov/articles/PMC12443230/.',
  stats: {
    sariHf: { name: 'SARI (Hugging Face)', unit: 'score', better: 'higher' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const table = tables(html).find(
      (t) => t[0]?.[0]?.text === 'Submission' && t[0]?.[1]?.text === 'SARI' && t[0]?.[3]?.text === 'BLEU',
    );
    if (!table) throw new Error('PLABA 2023 Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const subId = r[0]?.text?.replace(/\s*\*\s*$/, '').trim();
      const spec = subId ? SUBMISSIONS[subId] : undefined;
      const score = num(r[1]?.text);
      if (!spec || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [['sariHf', 2], ['bleu', 3], ['rougeL', 4], ['rouge1', 5], ['rouge2', 6]];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: spec.model,
        submitter: spec.submitter,
        setting: spec.setting,
        score,
        metrics,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
