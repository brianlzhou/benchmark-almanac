import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/csebuetnlp/xl-sum/master/README.md';
const MODEL = 'csebuetnlp/mT5_multilingual_XLSum';
const CARD = 'https://huggingface.co/' + MODEL;

// The original article uses a 500-pair sample. The authors release the
// larger evaluation split together with a new 50,000-step checkpoint.
// The model card's machine-readable header refers to XSum, a different test.
function english(markdown: string): number[] {
  const tables = markdown.split(/^## Benchmarks\s*$/m);
  if (tables.length !== 2) throw new Error('Missing XL-Sum test set scores');
  const section = tables[1].split(/^## /m)[0];
  const rows = [...section.matchAll(/^English \| ([\d.]+) \/ ([\d.]+) \/ ([\d.]+)\s*$/gm)];
  if (!section.includes('test sets') || !section.includes('Language | ROUGE-1 / ROUGE-2 / ROUGE-L') ||
    rows.length !== 1 || rows[0].slice(1).some(x => !/^\d+\.\d+$/.test(x) || Number(x) > 100)) {
    throw new Error('Review XL-Sum English test set values');
  }
  return rows[0].slice(1).map(Number);
}

export default {
  benchmark: 'xl-sum-english',
  static: 'paper',
  url: 'https://github.com/csebuetnlp/xl-sum#benchmarks',
  feed: FEED,
  terms: 'The XL-Sum authors publish the test results in the repository and model card under CC BY-NC-SA 4.0. This reader uses three published scores.',
  headline: 'ROUGE-L on all 11,535 English test examples in the revised XL-Sum release. The authors trained this multilingual mT5 checkpoint for 50,000 steps. They also report ROUGE-1 and ROUGE-2 on the same test.',
  stats: {
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const release = await fetchText(FEED);
    const splits = release.match(/^English \| en \| [^|\r\n]+ \| 306522 \| 11535 \| 11535 \| 329592 \| /gm);
    if (splits?.length !== 1 || !release.includes('| Train | Dev | Test | Total |') ||
        !release.includes('trained for 50k steps on the new data') || !release.includes(CARD)) {
      throw new Error('Review XL-Sum release or model');
    }
    const checkpoint = await fetchText(CARD + '/raw/main/README.md');
    if (!checkpoint.includes('finetuned on the 45 languages of [XL-Sum]') || !checkpoint.includes(MODEL)) {
      throw new Error('Review XL-Sum checkpoint identity');
    }
    const triple = english(release);
    if (triple.join() !== '37.601,15.1536,29.8817' || english(checkpoint).join() !== triple.join()) {
      throw new Error('Review the fixed XL-Sum English comparison');
    }
    const [rouge1, rouge2, score] = triple;
    return [{ model: MODEL, link: CARD, score, metrics: { rouge1, rouge2 } }];
  },
} satisfies Leaderboard;
