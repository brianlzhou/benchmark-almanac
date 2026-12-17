// BioCreative VII LitCovid evaluates multi-label topic classification of COVID-19 literature titles and abstracts.
// Table 5 of the authors’ arXiv manuscript reports Micro-F1, Macro-F1 and Instance F1, in that order.
// Keeps team submissions that explicitly name their underlying transformer or neural models, recording multi-model ensembles in `models`.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperPdfText } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/2204.09781v3';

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
  terms: 'Chen et al., Database (2022), doi:10.1093/database/baac069. Table 5 from the authors’ arXiv:2204.09781v3 manuscript. arXiv permits /pdf under robots.txt.',
  stats: {
    macroF1: { name: 'Macro-F1', unit: 'score', better: 'higher' },
    instanceF1: { name: 'Instance F1', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return litCovidRows(await paperPdfText(FEED));
  },
};

export function litCovidRows(paper: string): LeaderboardRow[] {
  const parts = paper.split('Table 5. Systems and performance.');
  const [block, end] = parts[1]?.split('Results and discussions') ?? [];
  if (parts.length !== 2 || !end || !/^\s*Multi-label classification for biomedical literature: an overview of the BioCreative\s+VII LitCovid Track/.test(paper)
      || !/Micro F1\s+Macro F1\s+Instance/.test(block) || !block.includes('Bioformer') || !block.includes('DUT914')) {
    throw new Error('BioCreative VII LitCovid Table 5 missing');
  }
  const rows: LeaderboardRow[] = [];
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9@/_-]+)\s+.+?\s+(0\.\d{4})\s+(0\.\d{4})\s+(0\.\d{4})\s*$/);
    if (!m) continue;
    const team = m[1].trim();
    if (!Object.hasOwn(TEAM_MODELS, team)) continue;
    const spec = TEAM_MODELS[team];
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
  return checked(rows, Object.keys(TEAM_MODELS).length);
}

export default board;
