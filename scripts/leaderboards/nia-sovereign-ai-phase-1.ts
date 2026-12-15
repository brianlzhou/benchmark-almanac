import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://www.msit.go.kr/eng/bbs/view.do?bbsSeqNo=42&mId=4&mPid=2&nttSeqNo=1212&sCode=eng';
const board: Leaderboard = {
  benchmark: 'nia-sovereign-ai-phase-1', static: 'paper', url, feed: url,
  terms: 'The Korean Ministry of Science and ICT publishes the phase 1 results in a public press release.',
  headline: 'NIA benchmark points out of 10 for the two teams with published scores in phase 1.',
  async fetch() {
    // The same paragraph also reports different 20- and 40-point evaluations.
    const match = /In the NIA benchmark evaluation, (SK Telecom) and (LG AI Research Institute) received the highest score, each earning (\d+(?:\.\d+)?) out of 10 points/.exec(text(await fetchText(url)));
    if (!match || +match[3] > 10) throw new Error('Missing phase 1 NIA results');
    return [match[1], match[2]].map(team => ({ model: team, submitter: team, score: +match[3] }));
  },
};
export default board;
