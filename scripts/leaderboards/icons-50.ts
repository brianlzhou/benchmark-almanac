// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// ICONS-50 tests image classifier robustness to held-out icon styles and held-out subtypes across 50 icon classes.
// Section 4.2 on page 8 reports Style Robustness and Subtype Robustness accuracies (%) for ResNet-20, DenseNet-40 and ResNeXt-29.
// MSDNet reports only Style Robustness (65.1%) without an exact Subtype Robustness number and is omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/1807.01697';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'icons-50',
  static: 'paper',
  url: 'https://arxiv.org/abs/1807.01697',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1807.01697 with robots.txt allowing PDF access.',
  headline: 'The paper reports Style Robustness and Subtype Robustness accuracies separately in Section 4.2 without a combined average, so this is the plain mean of both robustness accuracies.',
  parts: {
    styleRobustness: { name: 'Style robustness', unit: '%', better: 'higher' },
    subtypeRobustness: { name: 'Subtype robustness', unit: '%', better: 'higher' },
  },
  stats: {
    cleanVersionAcc: { name: 'Held-out version accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = (await pdfText(FEED)).replace(/\s+/g, ' ');
    const styleM = text.match(/ResNet only obtains (\d+\.\d+)% accuracy on the held out Microsoft-styled icons, and the DenseNet and ResNeXt do worse with (\d+\.\d+)% and (\d+\.\d+)% accuracy/);
    const cleanM = text.match(/ResNeXt achieves (\d+\.\d+)% accuracy, the DenseNet obtains (\d+\.\d+)% accuracy, and the ResNet (\d+\.\d+)% accuracy/);
    const subM = text.match(/ResNet is worst, as it obtains only (\d+\.\d+)% accuracy on the held out subtypes\. Meanwhile the DenseNet has (\d+\.\d+)% accuracy, and the ResNeXt has (\d+\.\d+)% accuracy/);
    if (!styleM || !cleanM || !subM) throw new Error('ICONS-50 Section 4.2 numbers missing');

    const specs: [string, number, number, number][] = [
      ['ResNet-20', Number(styleM[1]), Number(subM[1]), Number(cleanM[3])],
      ['DenseNet-40', Number(styleM[2]), Number(subM[2]), Number(cleanM[2])],
      ['ResNeXt-29 (8x32d)', Number(styleM[3]), Number(subM[3]), Number(cleanM[1])],
    ];
    const rows: LeaderboardRow[] = specs.map(([model, styleRobustness, subtypeRobustness, cleanVersionAcc]) => ({
      model,
      score: r2((styleRobustness + subtypeRobustness) / 2),
      metrics: { styleRobustness, subtypeRobustness, cleanVersionAcc },
    }));
    return checked(rows, 3);
  },
};

export default board;
