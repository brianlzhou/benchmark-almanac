import type { Leaderboard, LeaderboardRow } from './types.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchFlagshipPaper, paperModel, paperNumber } from '../lib/boards/flagship-paper.ts';
const FEED='https://arxiv.org/html/2411.02937';
const keys=['fast','slow','never','shortReasoning','longReasoning','noVisualSearch','visualSearch','zh','en'];
const board:Leaderboard={
  benchmark:'dyn-vqa',url:'https://github.com/Alibaba-NLP/OmniSearch',feed:FEED,static:'paper',headline:'Overall answer F1-Recall',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts:Object.fromEntries(keys.map(name=>[name,{name,unit:'%' as const}])),
  async fetch():Promise<LeaderboardRow[]> {
    const t=inlinePaperTables(await fetchFlagshipPaper(FEED)).find(t=>t[0]?.[0]==='Model'&&t[0]?.[1]==='Answer Update Frequency'&&t[0]?.[10]==='all');
    if(!t)throw new Error('Dyn-VQA main results table changed');
    let harness='';const rows:LeaderboardRow[]=[];
    for(const r of t.slice(2)){
      if(r[0].startsWith('Estimated Upper Bound'))break;
      if(r.every(v=>v===r[0])){harness=r[0];continue;}
      const score=paperNumber(r[10]);if(score===undefined)throw new Error('Invalid Dyn-VQA headline');
      const metrics:Record<string,number>={};for(const[i,k]of keys.entries()){const n=paperNumber(r[i+1]);if(n!==undefined)metrics[k]=n;}
      const name=paperModel(r[0]);
      // Preserve search products and agent systems under their own names rather than guessing backbone versions.
      rows.push({model:harness==='Original (M)LLMs'?name:`${harness==='Ours'?'':harness+' / '}${name} search system`,score,metrics});
    }
    return checked(rows,25);
  },
};
export default board;
