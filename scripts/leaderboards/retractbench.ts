import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.12398';
const stats:Record<string,BoardStat>={};
for(const [k,n]of Object.entries({claim:'RetractF1 with CLAIM',claimR:'Persistent retraction with CLAIM',claimH:'Grounded hold with CLAIM',
  gain:'RetractF1 gain with CLAIM',pact:'RetractF1 with PACT',direction:'RetractF1 after adding the revision direction'}))
  stats[k]={name:n,unit:'score',better:'higher'};
const counts=[5,10,20,45,50],thresholds=['0.35','0.50','0.65','0.80','0.95'];
for(const n of counts)stats['pairs'+n]={name:'CLAIM with '+n+' warmup pairs',unit:'score',better:'higher'};
for(const n of thresholds)stats['threshold'+n.slice(2)]={name:'CLAIM at revision threshold '+n,unit:'score',better:'higher'};
for(const n of [512,1024,2048,4096,8192]){
  stats['prefill'+n]={name:'Re-prefill per tick at '+n+' tokens',unit:'ms',better:'lower'};
  stats['cached'+n]={name:'PACT per tick at '+n+' tokens',unit:'ms',better:'lower'};
  stats['speed'+n]={name:'PACT speedup at '+n+' tokens',unit:'speedup',better:'higher'};
}
function check(ok:unknown):asserts ok{if(!ok)throw Error('RetractBench paper changed');}
function read(s:string){check(/^\+?[0-9,]+(?:\.\d+)?$/.test(s));return Number(s.replaceAll(',',''));}
function checkF1(a:number,b:number,c:number){
  check(a>=0 && a<=1 && b>=0 && b<=1 && Math.abs(2*a*b/(a+b)-c)<0.0016);
}
export default {
  benchmark:'retractbench',url:feed+'#Sx5.T1',feed,terms:PAPER_TERMS,static:'paper',
  headline:'RetractF1 combines persistent correction and grounded hold on 758 test items. It uses the anchored or native configuration. CLAIM results are separate.',
  parts:{retract:{name:'Persistent retraction on overturn items',unit:'score'},hold:{name:'Grounded hold on stable controls',unit:'score'}},stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('RetractBench') && html.includes('758') && html.includes('8,005'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const t=get('Sx5.T1'),ab=get('Sx5.T2');
    check(t.length===25 && ab.length===25 && t[0][1]==='Anchored / Native' && t[0][2]==='CLAIM' && ab[1][2]==='+PACT');
    const seen=new Map<string,LeaderboardRow>();
    for(let i=2;i<t.length;i++){
      const [model,...values]=t[i];
      if(i===2||i===15){check(model===(i===2?'Backbone configurations':'Streaming systems') && model===ab[i][0]);continue;}
      check(model && model===ab[i][0] && !seen.has(model) && values.length===7 && ab[i].length===5);
      const [retract,hold,score,claimR,claimH,claim,gain]=values.map(read);
      checkF1(retract,hold,score);checkF1(claimR,claimH,claim);
      const [base,pact,direction,final]=ab[i].slice(1).map(read);
      check(Math.abs(claim-score-gain)<0.00001 && base===score && final===claim);
      seen.set(model,{model,setting:i<15?'Anchored':'Native streaming',score,metrics:{retract,hold,claimR,claimH,claim,gain,pact,direction}});
    }
    for(const [j,tab]of [get('Sx6.T3'),get('Sx6.T4')].entries()){
      check(tab.length===4 && tab[0].slice(2).join('|')===(j?thresholds:counts).join('|'));
      for(const r of tab.slice(1)){
        const row=seen.get(r[0]);check(row?.metrics && read(r[1])===row.score && read(r[j?3:5])===row.metrics.claim);
        for(let i=0;i<5;i++)row.metrics[j?'threshold'+thresholds[i].slice(2):'pairs'+counts[i]]=read(r[i+2]);
      }
    }
    const latency=get('Sx6.T5');const m=seen.get('Qwen2-VL-7B')?.metrics;
    check(m && latency.length===6 && latency[0].join('|')==='Tokens|Re-prefill|PACT|Speedup');
    for(const r of latency.slice(1)){
      const n=read(r[0]),prefill=read(r[1]),cached=read(r[2]),speed=read(r[3].split(' ')[0]);
      // Milliseconds are printed to whole numbers. The speedup has one decimal.
      check(cached>0 && (prefill-0.5)/(cached+0.5)<=speed+0.05 && (prefill+0.5)/(cached-0.5)>=speed-0.05);
      m['prefill'+n]=prefill;m['cached'+n]=cached;m['speed'+n]=speed;
    }
    // Neither the paper nor the project identifies the two Qwen2-VL checkpoints as Instruct.
    return Array.from(seen.values(), r => ['Qwen2-VL-2B', 'Qwen2-VL-7B'].includes(r.model)
      ? { ...r, model: r.model + ' (checkpoint unspecified)' } : r);
  },
} satisfies Leaderboard;
