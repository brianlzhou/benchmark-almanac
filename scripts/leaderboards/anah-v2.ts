import type { Leaderboard, LeaderboardRow } from './types.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchFlagshipPaper, paperNumber, paperModel } from '../lib/boards/flagship-paper.ts';
const FEED='https://arxiv.org/html/2407.04693';
const keys=['personZh','personEn','eventZh','eventEn','thingZh','thingEn','locationZh','locationEn'];
const board:Leaderboard={
  benchmark:'anah-v2',url:'https://github.com/open-compass/ANAH',feed:FEED,static:'paper',headline:'Overall hallucination rate',
  terms:'The authors publish this paper publicly. ArXiv robots rules allow HTML access. Attribution remains with the authors.',
  parts:Object.fromEntries(keys.map(name=>[name,{name:name.replace(/(Zh|En)$/,' $1'),unit:'%' as const,better:'lower' as const}])),
  async fetch():Promise<LeaderboardRow[]> {
    // First such table is Table 7 using the final annotator. Later copies use earlier-stage annotators.
    const t=inlinePaperTables(await fetchFlagshipPaper(FEED)).find(t=>/^Model\|Setting\|Overall/.test(t[0]?.join('|')??''));
    if(!t)throw new Error('ANAH-v2 hallucination table changed');
    const rows:LeaderboardRow[]=[];
    for(const r of t.slice(2)){
      const score=paperNumber(r[2]);if(score===undefined)throw new Error('Invalid ANAH-v2 headline');
      if(!['w/o Ref','w/ Ref'].includes(r[1]))throw new Error('ANAH-v2 setting changed');
      const metrics:Record<string,number>={};
      for(const [i,k] of keys.entries()){const n=paperNumber(r[i+3]);if(n===undefined)throw new Error('Missing ANAH-v2 category');metrics[k]=n;}
      rows.push({model:paperModel(r[0]),score,setting:r[1]==='w/ Ref'?'With reference documents':'Without reference documents',metrics});
    }
    return checked(rows,26);
  },
};
export default board;
