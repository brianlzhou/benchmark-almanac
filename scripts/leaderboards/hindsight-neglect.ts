import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2306.09479';

// The prize authors give the exact number in a footnote. Figure 3 of the cited
// March 2023 GPT-4 Technical Report identifies the same experiment and metric.
// The other four points in that figure have no numeric labels.
export default {
  benchmark: 'hindsight-neglect',
  url: feed + '#footnote13',
  feed,
  static: 'paper',
  terms: 'The Inverse Scaling Prize authors report this accuracy in their public paper, section 5.1, footnote 13.',
  headline: 'GPT-4 accuracy in the March 2023 OpenAI report. The prize authors give the exact value in footnote 13.',
  aliases: { 'GPT-4': 'gpt-4-mar-2023' },
  async fetch() {
    const html = await paperHtml(feed);
    const paragraphs = html.match(/<p\b[^>]*\bid="S5\.SS1\.p2\.1"[^>]*>[\s\S]*?<\/p>/g);
    if (paragraphs?.length !== 1 || html.match(/\bid="footnote13"/g)?.length !== 1 ||
        !html.includes('arXiv:2306.09479v2') || !paragraphs[0].includes('id="footnote13"')) {
      throw new Error('Review the Hindsight Neglect paper version and footnote');
    }
    const passage = text(paragraphs[0]);
    if (createHash('sha256').update(passage).digest('hex') !== 'e19cfa94db96e09ddedf9c8f4279e56ba632a2f3f01df697cc59b398b68bc425') {
      throw new Error('Review the Hindsight Neglect result in context');
    }
    const score = passage.match(/jumps to (\d+)% for GPT-4\./);
    if (!score) throw new Error('Missing GPT-4 accuracy');
    return [{ model: 'GPT-4', score: Number(score[1]) }];
  },
} satisfies Leaderboard;
