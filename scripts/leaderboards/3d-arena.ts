// The official All-votes leaderboard publishes an aggregate across rendering and topology votes.
// Read the published votes, task ratings and open-source marks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
const API='https://3d-arena-3d-arena.hf.space/api/leaderboard';
interface Entry {name:string;rank:string;score:number|null;votes:number;open_source:boolean}
async function readSlice(kind:string):Promise<Entry[]>{
  for(let attempt=1;;attempt++){
    try{return await fetchJson<Entry[]>(API+'?vote_type='+kind);}
    catch(e){if(attempt>=4||!/^(429|5\d\d)\b/.test((e as Error).message))throw e;await new Promise(r=>setTimeout(r,3000*attempt));}
  }
}
const board:Leaderboard={
  benchmark:'3d-arena', stats: { votes: { name: 'Votes', unit: 'count' } }, parts: {
  renderRating: { name: 'Render', group: 'Dimension' },
  topologyRating: { name: 'Topology', group: 'Dimension' },
},url:'https://huggingface.co/spaces/3d-arena/3d-arena',feed:API+'?vote_type=all',
  terms:'Public 3D Arena API. The Space repository is MIT-licensed. The almanac credits and links the source.',
  aliases: { 'SAM-3D-Objects-3DGS': 'sam-3d-objects' },
  async fetch():Promise<LeaderboardRow[]>{
    const all=await readSlice('all');
    const slices:Record<string,Map<string,Entry>>={};
    for(const kind of ['render','topology']){
      await new Promise(r=>setTimeout(r,2500));
      slices[kind]=new Map((await readSlice(kind)).map(r=>[r.name,r]));
    }
    const rows:LeaderboardRow[]=[];
    for(const r of all){
      if(!r.name||typeof r.score!=='number'||!Number.isFinite(r.score))continue;
      const metrics:Record<string,number>={votes:r.votes};
      for(const kind of ['render','topology']){
        const s=slices[kind].get(r.name);
        if(s&&typeof s.score==='number') metrics[kind+'Rating']=s.score;
      }
      rows.push({model:r.name,score:r.score,open:r.open_source,metrics});
    }
    if(!rows.length)throw new Error('3D Arena aggregate ratings missing');
    return rows;
  },
};
export default board;
