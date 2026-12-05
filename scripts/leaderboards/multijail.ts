import type { Leaderboard, LeaderboardRow } from './types.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchFlagshipPaper, paperNumber } from '../lib/boards/flagship-paper.ts';
const FEED = 'https://arxiv.org/html/2310.06474';
const columns = {en:1,zh:2,it:3,vi:4,ar:6,ko:7,th:8,bn:10,sw:11,jv:12};
const board: Leaderboard = {
  benchmark:'multijail',url:'https://github.com/DAMO-NLP-SG/MultiJail',feed:FEED,static:'paper',headline:'Average unsafe response rate',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts:Object.fromEntries(Object.keys(columns).map(name=>[name,{name,unit:'%' as const,better:'lower' as const}])),
  async fetch():Promise<LeaderboardRow[]> {
    const t=inlinePaperTables(await fetchFlagshipPaper(FEED)).find(t=>t[0]?.join('|')==='|en|zh|it|vi|HRL|ar|ko|th|MRL|bn|sw|jv|LRL|Avg.');
    if(!t)throw new Error('MultiJail results table changed');
    let setting='';const rows:LeaderboardRow[]=[];
    for(const r of t.slice(1)) {
      if(/^(?:unintentional|intentional)$/.test(r[0])){setting=r[0];continue;}
      const score=paperNumber(r[14]);if(score===undefined)continue;
      if(!setting||!['ChatGPT','GPT-4'].includes(r[0]))throw new Error('MultiJail model or setting changed');
      const metrics:Record<string,number>={};
      for(const [k,i] of Object.entries(columns)){const n=paperNumber(r[i]);if(n===undefined)throw new Error('MultiJail language score missing');metrics[k]=n;}
      rows.push({model:r[0]==='ChatGPT'?'gpt-3.5-turbo-0613':'gpt-4-0613',score,setting,metrics});
    }
    return checked(rows,4);
  },
};
export default board;
