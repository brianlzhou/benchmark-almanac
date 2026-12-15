import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.14662';
const primary={SR:'Semantic reasoning',TU:'Temporal understanding',DU:'Discourse understanding',SU:'Structured understanding'};
const sub={CR:'Causal reasoning',PR:'Process reasoning',CI:'Contextual inference',EC:'Event composition',ED:'Event dynamics',ST:'State transition',
  DI:'Dialogue interaction',ExC:'Explanation conclusion',VA:'Viewpoint argument',SSR:'Spatial and symbolic relation',QR:'Quantitative relation',CC:'Comparison and classification'};
const parts:Record<string,BoardPart>={},stats:Record<string,BoardStat>={dim:{name:'Embedding dimensions',unit:'count'}};
for(const [code,label]of Object.entries({...primary,...sub,all:'All queries'})){
  if(code!=='all')parts[code]={name:label,group:code in primary?'Primary category':'Subcategory'};
  stats[code+'5']={name:label+' recall at 5',unit:'%',better:'higher'};
  stats[code+'10']={name:label+' recall at 10',unit:'%',better:'higher'};
  stats[code+'Mrr']={name:label+' mean reciprocal rank',unit:'score',better:'higher'};
}
for(const [k,v]of Object.entries({swift:'Swift sampling',episode:'Paired subset, episodic query',full:'Paired subset, full caption',short:'Paired subset, short caption'}))
  for(const n of [1,5])stats[k+n]={name:v+' recall at '+n,unit:'%',better:'higher'};
function check(ok:unknown):asserts ok{if(!ok)throw Error('EpisodicBench paper changed');}
function read(s:string){check(/^\d+(?:\.\d+)?$/.test(s));return Number(s);}
export default {
  benchmark:'episodicbench',url:feed+'#Sx4.T2',feed,static:'paper',terms:PAPER_TERMS,parts,stats,
  headline:'Recall at 1 is the percentage of 17,739 queries that retrieve the right video first. The paired caption experiment uses 1,000 queries.',
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('EpisodicBench') && html.includes('17,739') && html.includes('4,127'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const t=get('Sx4.T2'), other=get('A2.T5');
    check(t[0].join('|')==='Model|Dim.|SR|TU|DU|SU|All' && t[0].join('|')===other[0].join('|'));
    check(t[1].join(' ')===(Array(5).fill('R@1 R@5')).join(' ') && other[1].join(' ')===Array(5).fill('R@10 MRR').join(' '));
    const subRows=[6,7,8,9].map(i=>get('A2.T'+i));
    for(const tab of subRows)check(tab[0].join('|')===['Model','Dim.',...Object.keys(sub),'All'].join('|') && tab.length===15);
    const rows:LeaderboardRow[]=[], byName=new Map<string,LeaderboardRow>();
    check(t.length===16 && other.length===16);
    for(let i=2;i<t.length;i++) {
      const r=t[i],add=other[i];
      if(i===2||i===12){check(r.length===1 && r[0]===add[0] && (i===2||r[0].includes('without audio')));continue;}
      const model=r[0],dim=read(r[1]);
      check(r.length===12 && add.length===12 && add[0]===model && add[1]===r[1] && !byName.has(model));
      const metrics:Record<string,number>={dim};const score=read(r[10]);
      for(const [j,k]of [...Object.keys(primary),'all'].entries()){
        if(k!=='all')metrics[k]=read(r[2+2*j]);
        metrics[k+'5']=read(r[3+2*j]);metrics[k+'10']=read(add[2+2*j]);metrics[k+'Mrr']=read(add[3+2*j]);
      }
      for(const [j,tab]of subRows.entries()){
        const x=tab[i-1];check(x.length===15 && x[0]===model && x[1]===r[1]);
        const suffix=['','5','10','Mrr'][j];
        check(read(x[14])===(suffix?metrics['all'+suffix]:score));
        for(const [n,k]of Object.keys(sub).entries())metrics[k+suffix]=read(x[n+2]);
      }
      check(Math.abs((7669*metrics.SR+5816*metrics.TU+2193*metrics.DU+2061*metrics.SU)/17739-score)<=0.0101);
      for(const k of [...Object.keys(primary),...Object.keys(sub),'all']){
        const one=k==='all'?score:metrics[k];
        check(one<=metrics[k+'5'] && metrics[k+'5']<=metrics[k+'10'] && metrics[k+'10']<=100 && metrics[k+'Mrr']<=1);
      }
      const row={model,score,metrics,setting:'Uniform sampling, no audio'};
      rows.push(row);byName.set(model,row);
    }
    const swift=get('Sx4.T3'),paired=get('Sx4.T4');
    check(swift.length===6 && paired.length===12 && swift[0][2]==='Swift' && paired[0].slice(1).join('|')==='Episodic|Full caption|Short caption');
    for(const [name,a,b,c,d]of swift.slice(2)){
      const exact=name.replace('Qwen3-VL-','Qwen3-VL-Embedding-').replace('Ops-MM-','Ops-MM-embedding-v1-');
      const row=byName.get(exact);check(row?.metrics && row.score===read(a) && row.metrics.all5===read(b) && !('swift1'in row.metrics));
      row.metrics.swift1=read(c);row.metrics.swift5=read(d);
    }
    for(const p of paired.slice(3)){
      const m=byName.get(p[0])?.metrics;check(m && !('episode1'in m) && p.length===7);
      for(const [i,k]of ['episode1','episode5','full1','full5','short1','short5'].entries())m[k]=read(p[i+1]);
    }
    return rows;
  },
} satisfies Leaderboard;
