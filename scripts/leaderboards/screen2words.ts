// Google Research big_vision, PaliGemma README, lines 161–163 and 180–190, Captioning, Screen2words (train+dev), CIDEr (test), pt-224 and pt-448. The pt-896 cell is blank.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const paper = 'https://arxiv.org/html/2502.14786';

const feed = 'https://raw.githubusercontent.com/google-research/big_vision/HEAD/big_vision/configs/proj/paligemma/README.md';

export default {
  benchmark: 'screen2words',
  url: 'https://github.com/google-research/big_vision/tree/main/big_vision/configs/proj/paligemma#captioning',
  feed,
  static: 'paper',
  terms: 'Google Research publishes the PaliGemma transfer results in big_vision and the SigLIP 2 team publishes the companion comparison in Table 6.',
  headline: 'The score is CIDEr on Screen2Words test captions. The systems fine-tune on screenshot descriptions and use different image encoders and resolutions.',
  async fetch() {
    const readme = await fetchText(feed);
    const captioning = readme.split('#### Captioning')[1]?.split('####')[0] ?? '';
    const columns = captioning.match(/^Benchmark \(train split\) \| Metric \(split\) \| pt-224 \| pt-448 \| pt-896\s*$/m);
    const result = [...captioning.matchAll(/^\[Screen2words\]\([^)]+\) \(train\+dev\) \| CIDEr \(test\) \| ([\d.]+) \| ([\d.]+) \|[ \t]*$/gm)];
    if (!columns || result.length !== 1) throw new Error('Screen2Words captioning table changed');
    const rows: LeaderboardRow[] = ['pt-224', 'pt-448'].map((variant, i) => ({
      model: 'PaliGemma 3B ' + variant, setting: 'Fine-tuned on train and dev', score: numberIn(result[0][i + 1]),
    }));

    // Table 6 pads its positive values with invisible minus signs for alignment.
    const html = await paperHtml(paper);
    const visible = html.replaceAll('<span style="visibility:hidden">-</span>', '');
    const table = reviewedTable(flatInlinePaperTables(visible), 'f85491b7094bc3100205');
    const scores = table.find(cells => cells[0] === 'Screen2Words');
    if (scores?.length !== 8) throw new Error('Missing Screen2Words transfer row');
    const encoders = [
      'SigLIP L/16 256px', 'AIMv2 L/14 224px', 'SigLIP 2 L/16 256px',
      'SigLIP So400m/14 224px', 'SigLIP 2 So400m/14 224px',
      'SigLIP So400m/14 384px', 'SigLIP 2 So400m/14 384px',
    ];
    encoders.forEach((encoder, i) => rows.push({
      model: 'Gemma 2 2B + ' + encoder, score: numberIn(scores[i + 1]),
      setting: '50M training examples, then fine-tuned for captioning', link: paper + '#A1.T6',
    }));
    return checked(rows, 9);
  },
} satisfies Leaderboard;
