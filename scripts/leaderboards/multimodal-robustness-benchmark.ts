import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
const FEED = 'https://arxiv.org/html/2406.10638';
const board: Leaderboard = {
  benchmark: 'multimodal-robustness-benchmark', url: 'https://arxiv.org/abs/2406.10638', feed: FEED, static: 'paper',
  headline: 'Average robust accuracy',
  terms: 'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  async fetch() {
    return headlineRows(await fetchFlagshipPaper(FEED), { header: /Method\|Char\/Num[\s\S]*Avg\. RA/, score: 13,
      stop: /^Method\|.*Avg\. MR/, min: 15,
      rename: name => name === 'GPT4o (snapshot unspecified)' ? 'GPT-4o (snapshot unspecified)' : name === 'Claude3.5-Sonnet-0620' ? 'Claude-3.5-Sonnet-20240620' : name,
      metrics: Object.fromEntries(['character','presence','color','number','shape','posture','position','abstract','concrete','expert','action','relation'].map((k,i)=>[k,i+1])) });
  },
  parts: Object.fromEntries(['Character','Presence','Color','Number','Shape','Posture','Position','Abstract','Concrete','Expert','Action','Relation'].map(name=>[name.toLowerCase(),{name,unit:'%' as const}])),
};
export default board;
