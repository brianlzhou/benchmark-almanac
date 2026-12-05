import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
const FEED='https://arxiv.org/html/2507.13264';
const board:Leaderboard={
  benchmark:'triviaqa-speech',url:'https://arxiv.org/abs/2507.13264',feed:FEED,static:'paper',headline:'TriviaQA Speech accuracy',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  async fetch(){return headlineRows(await fetchFlagshipPaper(FEED),{header:/Model\|Llama QA\|Openbook QA\|MMLU/,score:5,min:4,
    rename:name=>name==='Voxtral Mini'?'Voxtral-Mini-3B-2507':name==='Voxtral Small'?'Voxtral-Small-24B-2507':name==='GPT-4o mini Audio'?'GPT-4o-mini-Audio (snapshot unspecified)':name});},
};
export default board;
