import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.17174';
const full:Record<string,string>={
  'Qwen3-Emb-0.6B':'Qwen3-Embedding-0.6B','Qwen3-Emb-8B':'Qwen3-Embedding-8B',
  'Qwen3VL-Emb-2B':'Qwen3-VL-Embedding-2B','Qwen3-VL-Emb-2B':'Qwen3-VL-Embedding-2B',
  'Qwen3-Rank-8B':'Qwen3-Reranker-8B',
};
function check(ok:unknown):asserts ok{if(!ok)throw Error('MM-SkillBench tables changed');}
function read(s:string){check(/^0\.\d{3}$/.test(s));return Number(s);}
export default {
  benchmark:'mm-skillbench',url:feed+'#S4.T2',feed,terms:PAPER_TERMS,static:'paper',
  headline:'Hit at 1 is the fraction of requests where the correct skill ranks first. Each configuration uses the same skill pool. Reranked entries credit both models.',
  stats:{
    mrr:{name:'Mean reciprocal rank at 10',unit:'score',better:'higher'},
    r10:{name:'Recall at 10',unit:'score',better:'higher'},r20:{name:'Recall at 20',unit:'score',better:'higher'},
    r50:{name:'Recall at 50',unit:'score',better:'higher'},
  },
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('MM-SkillBench') && html.includes('10.1145/3841452.3841490') && html.includes('Ops-MM-embedding-v1-7B'));
    const get=(n:number)=>{
      const p=html.split('id="S4.T'+n+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const rows:LeaderboardRow[]=[],control=get(4),repre=get(7);
    check(control.length===4 && repre.length===5 && control[3][0]==='Multimodal' && repre[4][0].includes('Visual Card'));
    for(const i of [2,3,5,6]){
      const t=get(i),multi=i===2||i===5,rerank=i>=5;
      check(t.length===(i===5?5:6) && t[0].slice(-5).join(' ')==='Hit@1 MRR@10 R@10 R@20 R@50');
      check(t[0][0]===(rerank?'Retriever + Reranker':'Model'));
      if(i===2){
        check(t[0][1]==='Params' && t[2][0].startsWith('Ops-MM-Emb ') && t[2][1]==='8B');
        check(t[5].slice(-5).join('|')===control[3].slice(-5).join('|') && t[5].slice(-5).join('|')===repre[4].slice(-5).join('|'));
      }
      if(i===3)check(t[5].slice(-5).join('|')===repre[3].slice(-5).join('|'));
      for(const r of t.slice(1)){
        check(r.length===(i===2?7:6));
        const v=r.slice(-5).map(read);check(v.every((x,j)=>!j||v[j-1]<=x));
        const [score,mrr,r10,r20,r50]=v;
        const models=r[0].replace(/ \(.+$/,'').split(' + ').map(k=>full[k]??k);
        check(models.length===(rerank?2:1) && models.every(x=>x.length>0));
        const setting=(multi?'Multimodal':'Text only')+' · '+(rerank?'retrieval and reranking · '+models[1]:'retrieval');
        const row:LeaderboardRow={model:models[0],score,setting,metrics:{mrr,r10,r20,r50}};
        if(rerank)row.models=models;
        // Table 2 lists 8B for Ops-MM-Emb while citing the 7B model. Leave its size unspecified.
        if(i===2 && r[1]==='2B')row.params=2;
        rows.push(row);
      }
    }
    check(new Set(rows.map(r=>r.model+' '+r.setting)).size===19);
    check(rows.length===19 && rows.filter(r=>r.models).length===9);
    return rows;
  },
} satisfies Leaderboard;
