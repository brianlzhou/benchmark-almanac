// VM14K tests Vietnamese medical question answering across difficulty levels.
// The headline is overall pass@3 accuracy, expressed as a percentage.
// Table 2 reports pass@3 and pass@1 accuracy for fifteen named language models.
import type {Leaderboard,LeaderboardRow} from './types.ts';import {paperHtml,PAPER_TERMS} from '../lib/boards/arxiv-throttled.ts';import {paperTables,grid,checked} from '../lib/boards/arxiv-span-tables.ts';const URL='https://arxiv.org/html/2506.01305';
const board:Leaderboard={
  benchmark:'vm14k',static:'paper',url:URL,feed:URL,terms:PAPER_TERMS,
  parts:{
    easy:{name:'Easy',group:'Difficulty'},
    medium:{name:'Medium',group:'Difficulty'},
    hard:{name:'Hard',group:'Difficulty'},
  },
  stats:{
    passAt1:{name:'pass@1',unit:'%',better:'higher'},
    passAt1Easy:{name:'Easy pass@1',unit:'%',better:'higher'},
    passAt1Medium:{name:'Medium pass@1',unit:'%',better:'higher'},
    passAt1Hard:{name:'Hard pass@1',unit:'%',better:'higher'},
  },
  async fetch() {
    const ts = paperTables(await paperHtml(URL)).map(grid);
    const t = ts.find(x => x.some(r => r.includes('pass@3')) && x[1]?.[0] === 'Models');
    if (!t) throw new Error('VM14K table missing');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.slice(2)) {
      const model = r[0];
      if (model && r.every(cell => cell === model)) {
        if (model === 'Closed-source models') open = false;
        else if (model === 'Open-source models' || model === 'Open-source medical specialized models') open = true;
        else open = undefined;
        continue;
      }
      const score = Number(r[1]);
      if (!model || model.includes('models') || !Number.isFinite(score)) continue;
      rows.push({ model: model.replace(/\s*\[.*$/, '').trim(), score, open,
        metrics: { easy: Number(r[2]), medium: Number(r[3]), hard: Number(r[4]), passAt1: Number(r[5]),
          passAt1Easy: Number(r[6]), passAt1Medium: Number(r[7]), passAt1Hard: Number(r[8]) } });
    }
    return checked(rows, 10);
  },
};
export default board;
