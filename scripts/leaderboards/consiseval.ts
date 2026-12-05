import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
const FEED = 'https://arxiv.org/html/2406.12809';
const board: Leaderboard = {
  benchmark:'consiseval',url:'https://github.com/QwenLM/ConsisEval',feed:FEED,static:'paper',headline:'Average consistency score',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts:{ code:{name:'Code consistency',unit:'%'},instruction:{name:'Instruction consistency',unit:'%'},math:{name:'Math consistency',unit:'%'} },
  async fetch() {
    return headlineRows(await fetchFlagshipPaper(FEED),{header:/Models\|Code[\s\S]*Avg CS/,score:10,start:2,min:19,
      metrics:{code:3,instruction:6,math:9},
      rename:name=>name.startsWith('GPT-4 Turbo')?'gpt-4-0125-preview':name==='GPT-3.5 Turbo (snapshot unspecified)'?'gpt-3.5-turbo-0125':name==='Claude-3 Opus'?'claude-3-opus-20240229':name==='Mistral-7B-Instruct'?'Mistral-7B-Instruct (version unspecified)':name });
  },
};
export default board;
