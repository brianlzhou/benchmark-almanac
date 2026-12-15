// EBM-NLP evaluates span tagging of Participants, Interventions, and Outcomes (PIO) in clinical trial abstracts.
// Reads Table 12 (test-set baseline PIO span tagging F1 for CRF and LSTM-CRF) from the ACL 2018 Anthology PDF.
// Headline is the unweighted mean F1 (%) across Participants, Interventions, and Outcomes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/P18-1019.pdf';

const board: Leaderboard = {
  benchmark: 'ebm-nlp',
  static: 'paper',
  url: 'https://aclanthology.org/P18-1019/',
  feed: FEED,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/P18-1019/.',
  parts: {
    participants: { name: 'Participants F1', unit: '%' },
    interventions: { name: 'Interventions F1', unit: '%' },
    outcomes: { name: 'Outcomes F1', unit: '%' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper
      .split('Table 12: Baseline models (on the test set) for the')[0]
      ?.split('CRF             Precision   Recall   F-1')
      .at(-1);
    if (!block?.includes('LSTM-CRF')) throw new Error('EBM-NLP Table 12 missing');
    const parseSection = (chunk: string) => {
      const p = chunk.match(/Participants\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)/);
      const i = chunk.match(/Interventions\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)/);
      const o = chunk.match(/Outcomes\s+\d+\.\d+\s+\d+\.\d+\s+(\d+\.\d+)/);
      if (!p || !i || !o) throw new Error('EBM-NLP Table 12 PIO row missing');
      const participants = Math.round(Number(p[1]) * 1000) / 10;
      const interventions = Math.round(Number(i[1]) * 1000) / 10;
      const outcomes = Math.round(Number(o[1]) * 1000) / 10;
      return {
        score: Math.round(((participants + interventions + outcomes) / 3) * 100) / 100,
        metrics: { participants, interventions, outcomes },
      };
    };
    const [crfChunk, lstmChunk] = block.split('LSTM-CRF');
    const crf = parseSection(crfChunk);
    const lstm = parseSection(lstmChunk);
    const rows: LeaderboardRow[] = [
      { model: 'CRF', score: crf.score, setting: 'PIO span tagging, test', metrics: crf.metrics },
      { model: 'LSTM-CRF', score: lstm.score, setting: 'PIO span tagging, test', metrics: lstm.metrics },
    ];
    return checked(rows, 2);
  },
};

export default board;
