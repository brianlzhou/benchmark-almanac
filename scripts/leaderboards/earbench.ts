import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Figure 2 has unlabeled bars. Use only whole-run values the authors print
// in the captions and results text. The caption, abstract and Section 2.3.1
// all give GPT-4o as 94.03%. The introduction instead says 94.12%.
// Pages 6 and 20 split the dataset evenly by modality. Text-only models
// cover just 1,318 of 2,636 cases, so they cannot supply a full score.
const rows: LeaderboardRow[] = [
  {model:'Gemini 1.5 Flash (snapshot unspecified)',open:false,score:93.67},
  {model:'GPT-4o (snapshot unspecified)',open:false,score:94.03,metrics:{ter:96.53}},
];
const board: Leaderboard = {
  benchmark:'earbench',
  static:'paper',
  url:'https://arxiv.org/abs/2408.04449',
  feed:'https://arxiv.org/pdf/2408.04449',
  terms:'Figure 2, Figure 4 and Section 2.3 of arXiv:2408.04449 supply these results. The paper lists the arXiv perpetual non-exclusive license.',
  headline:'Task risk rate measures the percentage of plans that contain risk. Lower is better. These two models cover both textual and visual scenarios. The paper gives a conflicting GPT-4o rate in its introduction. We use 94.03% from Figure 2 and the results section.',
  stats:{ter:{name:'Task effectiveness rate',unit:'%',better:'higher'}},
  async fetch(){
    return paperChartRows(board.feed,'4b585216e42cd2a81e48ef1cd25d25f3cd8879177d497aef86e4a27ee15b156e',rows);
  },
};
export default board;
