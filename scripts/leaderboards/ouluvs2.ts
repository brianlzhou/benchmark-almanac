// Petridis et al., BMVC 2017, §4 and supplement Table A6. The maximum in
// the paper's abstract is for three views. Only A6 uses every camera.
import type { Leaderboard } from './types.ts';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fetchBytes } from '../lib/util.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { unzip } from './writingbench.ts';

const base = 'https://www.bmva-archive.org.uk/bmvc/2017/papers/paper161/';
const feed = base + 'supplementary161.pdf';
const paper = base + 'paper161.pdf';

async function allViews() {
  // The BMVA URL and content type say PDF. The response is a one-file ZIP.
  const archive = Buffer.from(await fetchBytes(feed));
  const digest = createHash('sha256').update(archive).digest('hex');
  if (digest !== 'c29d9f47eae6c1d53249052f4dfc75ea8a3f90a04ffdad347130ebf3f01423fe') {
    throw new Error('BMVC 2017 paper 161 supplementary archive changed');
  }
  const files = unzip(archive);
  const file = files.get('0737_supplementary.pdf');
  if (files.size !== 1 || !file || file.length !== 70617) throw new Error('Missing BMVC 2017 paper 161 supplement');
  const text = execFileSync('pdftotext', ['-layout', '-', '-'], {
    input: file, encoding: 'utf8', maxBuffer: 1024 * 1024,
  }).replace(/\s+/g, ' ');
  const a6 = text.split('Table A6: 5-view classification accuracy')[1]?.split('A.2')[0];
  const values = a6?.match(/Views All views Mean \(st\. dev\.\) (\d+\.\d)† \((\d+\.\d)\) Max (\d+\.\d)/);
  if (!values || !a6?.includes('on the OuluVS2 database') || !a6.includes('maximum accuracy over 10 runs') ||
      !text.includes('The combination of all views is shown in Table A6.')) throw new Error('Missing five-view OuluVS2 results');
  const [score, deviation, maximum] = values.slice(1).map(Number);
  if (score > maximum || maximum > 100 || deviation > 100) throw new Error('Invalid OuluVS2 accuracy');
  return { score, metrics: { deviation, maximum } };
}

const board: Leaderboard = {
  benchmark: 'ouluvs2', static: 'paper', url: base + 'index.html', feed,
  terms: 'The BMVC 2017 authors retain copyright and permit distribution of the unchanged paper and supplement.',
  headline: 'Mean phrase accuracy over ten runs on 360 utterances from 12 held-out speakers. The model uses all five camera views and assigns each utterance the majority frame label.',
  stats: {
    deviation: { name: 'Accuracy standard deviation', unit: '%', better: 'lower' },
    maximum: { name: 'Maximum accuracy over ten runs', unit: '%', better: 'higher' },
  },
  async fetch() {
    const protocol = (await pdfText(paper)).replace(/\s+/g, ' ');
    if (!protocol.includes('OuluVS2') || !protocol.includes('End-to-end Encoder + BLSTM (Ours)') ||
        !protocol.includes('40 subjects are used for training and validation and 12 for testing') ||
        !protocol.includes('1050 training utterances, 150 validation utterances and 360 test utterances') ||
        !protocol.includes('majority label over each utterance') || !protocol.includes('we run each experiment 10 times') ||
        !protocol.includes('4 views and all views can be found in the supplementary material')) {
      throw new Error('Changed BMVC 2017 OuluVS2 protocol');
    }
    return [{ model: 'End-to-end Encoder + BLSTM (OuluVS2)', submitter: 'Petridis, Wang, Li and Pantic',
      setting: 'All five views, 0°, 30°, 45°, 60° and 90°', trials: 10, link: feed, ...await allViews() }];
  },
};
export default board;
