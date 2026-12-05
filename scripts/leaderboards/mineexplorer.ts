import type { Leaderboard } from './types.ts';
import { headlineRows, fetchFlagshipPaper } from '../lib/boards/flagship-paper.ts';
const FEED = 'https://arxiv.org/html/2605.30931';
const metrics = {simpleSuccess:5,hardSuccess:10,precision:11,recall:12,accuracy:13,milestoneSuccess:14};
const board: Leaderboard = {
  benchmark:'mineexplorer',url:'https://github.com/meituan-longcat/MineExplorer',feed:FEED,static:'paper',headline:'Overall task success rate',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts:{simpleSuccess:{name:'Single-hop task success',unit:'%'},hardSuccess:{name:'Multi-hop task success',unit:'%'},precision:{name:'Precision',unit:'%'},recall:{name:'Recall',unit:'%'},accuracy:{name:'Accuracy',unit:'%'},milestoneSuccess:{name:'Milestone success rate',unit:'%'}},
  async fetch() {
    return headlineRows(await fetchFlagshipPaper(FEED),{header:/Model\|Single-Hop Tasks \(Simple\)[\s\S]*Overall/,score:15,start:2,min:18,metrics});
  },
};
export default board;
