// BioCreative VII LitCovid evaluates multi-label topic classification of COVID-19 literature titles and abstracts.
// Reads Table 5 from the CC BY 4.0 Database overview paper (Oxford ORA copy), reporting Micro-F1 as headline and Macro-F1 and Instance F1 in stats.
// Keeps team submissions that explicitly name their underlying transformer or neural models, recording multi-model ensembles in `models`.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://ora.ox.ac.uk/objects/uuid:2d7a2036-5b3b-4a94-a5e6-fcce75cfcd9b/files/rbz60cw82j';

const TEAM_MODELS: Record<string, { model: string; models?: string[] }> = {
  Bioformer: { model: 'Bioformer', models: ['BioBERT', 'PubMedBERT', 'Bioformer'] },
  CLaC: { model: 'ClinicalBERT' },
  'CUNI-NU': { model: 'SciBERT' },
  DonutNLP: { model: 'BioBERT' },
  DUT914: { model: 'BioBERT' },
  FSU2021: { model: 'PubMedBERT' },
  ITTC: { model: 'SciBERT', models: ['SciBERT', 'SPECTER', 'BioELECTRA'] },
  KnowLab: { model: 'PubMedBERT', models: ['BlueBERT-Base', 'PubMedBERT'] },
  Opscidia: { model: 'BERT' },
  polyu_cbsnlp: {
    model: 'PubMedBERT',
    models: ['BioBERT-Base', 'BioBERT-Large', 'PubMedBERT', 'CovidBERT', 'BioELECTRA', 'BioM-ELECTRA', 'BioMed-RoBERTa'],
  },
  'robert-nlp': { model: 'SciBERT' },
  TCSR: { model: 'BioBERT' },
};

const board: Leaderboard = {
  benchmark: 'biocreative-vii-litcovid',
  static: 'paper',
  url: 'https://doi.org/10.1093/database/baac069',
  feed: FEED,
  terms: 'Open-access Database article under CC BY 4.0 archived by Oxford University Research Archive at https://doi.org/10.1093/database/baac069.',
  stats: {
    macroF1: { name: 'Macro-F1', unit: 'score', better: 'higher' },
    instanceF1: { name: 'Instance F1', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 5. Systems and performance.')[1]?.split('completely discarding the output')[0];
    if (!block?.includes('Bioformer') || !block.includes('DUT914')) {
      throw new Error('BioCreative VII LitCovid Table 5 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9@/_-]+)\s+.+?\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s*$/);
      if (!m) continue;
      const team = m[1].trim();
      const spec = TEAM_MODELS[team];
      if (!spec) continue;
      rows.push({
        model: spec.model,
        ...(spec.models ? { models: spec.models } : {}),
        submitter: team,
        setting: `Team ${team}`,
        score: Number(m[2]),
        metrics: {
          macroF1: Number(m[3]),
          instanceF1: Number(m[4]),
        },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
