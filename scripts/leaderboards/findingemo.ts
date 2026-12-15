// FindingEmo evaluates whole-image emotion recognition across eight primary emotion leaves (Emo8) in multi-person scenes.
// Table 7 on page 27 reports Emo8 test accuracy, F1, weighted F1 and average precision (averaged over 10 runs) for 13 vision models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/2402.01355';
const r2 = (v: number) => Math.round(v * 100) / 100;

const MODELS = [
  'EmoNet',
  'AlexNet',
  'AlexNet (Places365)',
  'VGG16',
  'ResNet-18',
  'ResNet-18 (Places365)',
  'ResNet-50',
  'ResNet-50 (Places365)',
  'ResNet-101',
  'DenseNet-161',
  'DenseNet-161 (Places365)',
  'DINOv2',
  'CLIP',
] as const;

// Format .xxxyy means mean = 0.xxx (converted to %) and std = 0.0yy (converted to %).
function parseMeanStd(tok: string): { mean: number; std: number } {
  const m = tok.match(/^\.(\d{3})(\d{2})$/);
  if (!m) throw new Error(`Unexpected FindingEmo cell: ${tok}`);
  return { mean: r2(Number(m[1]) / 10), std: r2(Number(m[2]) / 10) };
}

const board: Leaderboard = {
  benchmark: 'findingemo',
  static: 'paper',
  url: 'https://arxiv.org/abs/2402.01355',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2402.01355 with robots.txt allowing PDF access.',
  stats: {
    f1: { name: 'Macro F1', unit: '%', better: 'higher' },
    weightedF1: { name: 'Weighted F1', unit: '%', better: 'higher' },
    avgPrecision: { name: 'Average precision', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 7: Test results: Emo8 classification'));
    if (!page) throw new Error('FindingEmo Table 7 not found');

    const lines = page.split(/\r?\n/);
    const getRow = (label: RegExp) => {
      const line = lines.find((l) => label.test(l));
      if (!line) throw new Error(`FindingEmo row missing: ${label}`);
      const vals = [...line.matchAll(/\.\d{5}/g)].map((m) => parseMeanStd(m[0]));
      if (vals.length !== MODELS.length) throw new Error(`Expected ${MODELS.length} values in ${label}, got ${vals.length}`);
      return vals;
    };

    const acc = getRow(/\bAccuracy\b/);
    const f1 = getRow(/^\s*F1\s+\./);
    const wf1 = getRow(/\bWeighted F1\b/);
    const ap = getRow(/\bAvg\.Prec\./);

    const rows: LeaderboardRow[] = MODELS.map((model, i) => ({
      model,
      trials: 10,
      score: acc[i].mean,
      metrics: {
        std: acc[i].std,
        f1: f1[i].mean,
        weightedF1: wf1[i].mean,
        avgPrecision: ap[i].mean,
      },
    }));
    return checked(rows, 13);
  },
};

export default board;
