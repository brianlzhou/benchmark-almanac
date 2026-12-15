// The paper reports no numeric overall table across its mixed AUPRC and correlation tasks, so the headline is VEP AUPRC (first column of Table 2).
// mRNABench evaluates nucleotide foundation models via linear probes across 10 mature human mRNA prediction datasets (10 random seeds).
// Reads Table 2 from the bioRxiv preprint PDF, keeping all other nine dataset metrics in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://www.biorxiv.org/content/biorxiv/early/2025/07/08/2025.07.05.662870.full.pdf';

const board: Leaderboard = {
  benchmark: 'mrnabench',
  static: 'paper',
  url: 'https://www.biorxiv.org/content/10.1101/2025.07.05.662870',
  feed: FEED,
  terms: 'Public bioRxiv preprint at https://doi.org/10.1101/2025.07.05.662870.',
  headline: 'The paper reports no numeric overall table across mixed AUPRC and correlation tasks, so this is the VEP AUPRC column (first column of Table 2).',
  parts: {
    mrlMpraR: { name: 'MRL MPRA (Pearson R)', group: 'Local', unit: 'score' },
    eclipAuprc: { name: 'eCLIP (AUPRC)', group: 'Local', unit: '%' },
    mrnaLocLr: { name: 'mRNA Loc-LR (AUPRC)', group: 'Global RNA', unit: '%' },
    mrnaLocSr: { name: 'mRNA Loc-SR (AUPRC)', group: 'Global RNA', unit: '%' },
    hlR: { name: 'Half-life (Pearson R)', group: 'Global RNA', unit: 'score' },
    mrlR: { name: 'MRL (Pearson R)', group: 'Global RNA', unit: 'score' },
    mrlHlPairR: { name: 'MRL-HL-Pair (Pearson R)', group: 'Global RNA', unit: 'score' },
    protLocAuprc: { name: 'Protein localization (AUPRC)', group: 'Global Protein', unit: '%' },
    goAuprc: { name: 'Gene Ontology (AUPRC)', group: 'Global Protein', unit: '%' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Table 2: Linear probe results.')[1]?.split('We observe that Evo2 performs')[0];
    if (!block?.includes('Evo2') || !block.includes('RiNALMo')) {
      throw new Error('mRNABench Table 2 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9.\-_ ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = m[1].trim();
      if (/^Naive Baseline$/i.test(model)) continue;
      rows.push({
        model,
        score: Number(m[2]),
        setting: 'Linear probe',
        trials: 10,
        metrics: {
          mrlMpraR: Number(m[3]),
          eclipAuprc: Number(m[4]),
          mrnaLocLr: Number(m[5]),
          mrnaLocSr: Number(m[6]),
          hlR: Number(m[7]),
          mrlR: Number(m[8]),
          mrlHlPairR: Number(m[9]),
          protLocAuprc: Number(m[10]),
          goAuprc: Number(m[11]),
        },
      });
    }
    return checked(rows, 18);
  },
};

export default board;
