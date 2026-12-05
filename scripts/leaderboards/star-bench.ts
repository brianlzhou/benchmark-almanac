import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
const FEED = 'https://arxiv.org/html/2510.24693';
const keys = ['range','sensitivity','perception','continuous','discrete','temporal','localization','relation','trajectory','spatial'];
const board: Leaderboard = {
  benchmark:'star-bench',url:'https://arxiv.org/abs/2510.24693',feed:FEED,static:'paper',headline:'Macro accuracy',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts:Object.fromEntries(keys.map(name=>[name,{name:name[0].toUpperCase()+name.slice(1),unit:'%' as const}])),
  async fetch() {
    return headlineRows(await fetchFlagshipPaper(FEED), {header:/Models\|Size\|Foundational Perception[\s\S]*MA \(%\)/, score:12,start:2,min:19,
      metrics:Object.fromEntries(keys.map((k,i)=>[k,i+2])),
      rename:name => name === 'GPT-4o Audio' ? 'gpt-4o-audio-preview-2025-06-03' : name });
  },
};
export default board;
