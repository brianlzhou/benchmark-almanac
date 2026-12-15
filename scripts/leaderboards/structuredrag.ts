import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Section 2.3 prints the four full-task means. Figure 1 identifies the six
// parts. In particular, 25% belongs to the plural GenerateAnswersWithConfidence.
// The single-task OPRO experiment in Section 2.4 is separate.
const gemini = 'Gemini 1.5 Pro (snapshot unspecified)';
const llama = 'Llama 3 8B Instruct';
const rows: LeaderboardRow[] = [
  {model:gemini,setting:'Zero-shot, Follow the Format',score:86.8,metrics:{answerable:50.9,answer:100,single:100,multiple:99.1,paraphrase:70.5,context:100,acrossPrompts:93.4}},
  {model:gemini,setting:'Zero-shot, f-String',score:100,metrics:{answerable:100,answer:100,single:100,multiple:100,paraphrase:100,context:100,acrossPrompts:93.4}},
  {model:llama,params:8,setting:'Zero-shot, Follow the Format, 4-bit',score:76.5,metrics:{answerable:61.6,answer:89.3,single:93.8,multiple:25,paraphrase:100,context:89.3,acrossPrompts:71.7}},
  {model:llama,params:8,setting:'Zero-shot, f-String, 4-bit',score:67.0,metrics:{answerable:100,answer:92,single:99.1,multiple:64.3,paraphrase:0,context:46.4,acrossPrompts:71.7}},
];
const board: Leaderboard = {
  benchmark:'structuredrag',
  static:'paper',
  url:'https://arxiv.org/abs/2408.11061',
  feed:'https://arxiv.org/pdf/2408.11061',
  terms:'The authors report these results in Figure 1 and Section 2.3 of arXiv:2408.11061 under CC BY 4.0.',
  headline:'The authors report response formatting success across all six tasks for each model and prompting method. They used the Gemini API and 4-bit Llama 3 through Ollama.',
  parts: {
    answerable:'AssessAnswerability',answer:'GenerateAnswer',single:'GenerateAnswerWithConfidence',
    multiple:'GenerateAnswersWithConfidence',paraphrase:'ParaphraseQuestions',context:'RateContext',
  },
  stats:{acrossPrompts:{name:'Mean across both prompts',unit:'%',better:'higher',note:'The paper reports this combined score once per model. It applies to both rows.'}},
  async fetch(){
    return paperChartRows(board.feed,'a61f5e637bbdbf71d2f0df2cbf20aeefec6a09020d2e2ac1575cce2b67da3591',rows);
  },
};
export default board;
