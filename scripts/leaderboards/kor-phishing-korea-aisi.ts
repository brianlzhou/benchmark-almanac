import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Korea AI Safety Institute, Appendix 1, PDF p. 5, classification accuracy table. Appendix 3, PDF p. 7, group sizes.
const rows: PaperComponents[] = [
  { model: 'Kanana Essence 1.5 9.8B Instruct', metrics: { web: 83, link: 88 }, params: 9.8 },
  { model: 'Llama 3.1 8B (edition unspecified)', metrics: { web: 89, link: 90 }, params: 8 },
  { model: 'Mistral 0.3 7B (edition unspecified)', metrics: { web: 26, link: 46 }, params: 7 },
];

const board: Leaderboard = {
  benchmark: 'kor-phishing-korea-aisi',
  url: 'https://eiec.kdi.re.kr/policy/callDownload.do?filenum=1&num=275404&dtime=20261112151915',
  feed: 'https://eiec.kdi.re.kr/policy/callDownload.do?filenum=1&num=275404&dtime=20261112151915',
  terms:
    'The result source is Korea AI Safety Institute, Appendix 1, page 5, classification accuracy table. Appendix 3, page 7, group sizes.',
  static: 'paper',
  headline:
    'We average the reported classification accuracies for 100 web requests and 100 links. Each group has equal weight.',
  parts: {
    web: { name: 'Web requests', unit: '%', better: 'higher' },
    link: { name: 'Links', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'a74e3c5dd7b1f154f5925bb101632982c9c6f14023f96d6aa851f33d502dc0bf',
      completePaperScores(rows, { kind: 'mean', keys: ['web', 'link'] }),
    );
  },
};
export default board;
