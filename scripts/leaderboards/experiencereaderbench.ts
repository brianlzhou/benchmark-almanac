import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text, tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.16090';
const labels=['None','Local Cases','Local Cases + Distractors','Team Principles','Team Summary'];
const short:Record<string,string>={Astra:'GPT-6.2 Astra',Sol:'GPT-6.2 Sol',Kimi:'Kimi K3.1 Pro',Gemini:'Gemini 4 Carbon','Q-27B':'Qwen3.5-27B','Q-9B':'Qwen3.5-9B',DeepSeek:'DeepSeek V4.1 Flash'};
const stats:Record<string,BoardStat>={
  vsSummary:{name:'Team principles minus team summary in points',unit:'score'},
  same:{name:'Same decision for both variants',unit:'%',better:'lower'},
  test:{name:'Pair accuracy on the 288 held-out pairs',unit:'%',better:'higher'},
  second:{name:'Second run minus first in points',unit:'score'},
  secondContrast:{name:'Second run change in the team memory difference',unit:'score'},
  vsLocal:{name:'Change from adding distractors in points',unit:'score'},
  near:{name:'Near-match cited on distractor inputs',unit:'%',better:'lower'},
};
for(const [k,v]of Object.entries({asked:'Ask',read:'Read',write:'Write',transfer:'Transfer',stop:'Stop'}))
  stats[k]={name:v+' decisions without memory',unit:'count'};
for(const [k,v]of Object.entries({stopExact:'Stop',transferExact:'Transfer',writeExact:'Write'}))
  stats[k]={name:v+' family, individual action accuracy',unit:'%',better:'higher',note:'256 individual variants. The headline requires both variants in a pair.'};
function check(ok:unknown):asserts ok{if(!ok)throw Error('ExperienceReaderBench paper changed');}
function read(s:string){check(/^[+-]?\d+(?:\.\d+)?$/.test(s));return Number(s);}
function close(a:number,b:number){check(Math.abs(a-b)<0.101);}
function rate(s:string,n:number){
  const v=read(s);check(v>=0 && v<=100 && Math.abs(v-Math.round(v*n/100)*100/n)<0.0501);return v;
}
type Entry=LeaderboardRow & {metrics:Record<string,number>};
export default {
  benchmark:'experiencereaderbench',url:feed+'#A4.T16',feed,terms:PAPER_TERMS,static:'paper',
  headline:'Each row measures both answers correct on the same 384 pairs, with one memory condition and one effort setting. A correct answer matches the decision, tool and required arguments.',
  parts:{direct:{name:'Direct evidence',unit:'%',note:'192 pairs.'},indirect:{name:'Indirect evidence',unit:'%',note:'192 pairs.'}},stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('ExperienceReaderBench') && html.includes('3,840') && html.includes('cf571c76f8ed9e2cb248241ef679e7dd7089c2db00521f88d034c5a14dc12dc6'));
    const get=(n:number)=>{
      const p=html.split('id="A4.T'+n+'"');check(p.length===2);
      const f=p[1].split('</figure>')[0].split('<figcaption')[0];
      // Several scaled LaTeXML tables use spans for both rows and cells.
      if(f.includes('<table'))return tables(f)[0].map(r=>r.map(c=>c.text));
      return f.split(/<span\b[^>]*class="ltx_tr[ "][^>]*>/).slice(1).map(r=>r.split(/<span\b[^>]*class="ltx_td[ "][^>]*>/).slice(1).map(text));
    };
    const a=get(16),conditions=get(10);
    check(a.length===40 && a[0].join('|')==='Model|Effort|None|Local Cases|Local Cases|Team|Team|T. Princ.');
    check(a[1].slice(4,7).join('|')==='+ Distractors|Principles|Summary');
    check(labels.every((x,i)=>conditions[i+1][0]===x));
    const byModel=new Map<string,Entry[][]>(),defaults=new Map<string,Entry[]>(),rows:Entry[]=[];
    let model='',restricted=false;
    for(const r of a.slice(2)){
      if(r.length===8){
        restricted=r[0].endsWith(' ‡');model=r[0].replace(/ ‡$/,'');
        check(model && !byModel.has(model));byModel.set(model,[]);
      }else check(r.length===7);
      const [effort,...numbers]=r.slice(-7),v=numbers.slice(0,5).map(s=>rate(s,384)),diff=read(numbers[5]);
      check(['low','default','xhigh','minimal','none','max','thinking','no thinking'].includes(effort));
      close(v[3]-v[4],diff);
      const style=restricted && effort==='default'?'default (medium)':effort;
      const batch=labels.map((s,j):Entry=>({model,score:v[j],setting:s+' · '+style,metrics:{}}));
      batch[3].metrics.vsSummary=diff;
      byModel.get(model)!.push(batch);rows.push(...batch);
      if(effort==='thinking'||effort==='default'){check(!defaults.has(model));defaults.set(model,batch);}
    }
    check(new Set(rows.map(r=>r.model+' '+r.setting)).size===190);
    check(rows.length===190 && defaults.size===14 && byModel.size===14);
    const tiers=get(19),actions=get(22),decision=get(12),retest=get(15),held=get(21),dist=get(20);
    check(tiers.length===13 && actions.length===13 && decision.length===14 && retest.length===10 && held.length===10 && dist.length===13);
    check(tiers[0].join('|')==='|None|Local Cases|+ Distractors|Team Principles|Team Summary' && tiers[0].join('|')===actions[0].join('|'));
    check(tiers[1].slice(1).join('|')===Array(5).fill('Dir.|Ind.').join('|'));
    check(dist[1].slice(1).join('|')==='Lo|Def|Hi|Lo|Def|Hi');
    check(html.includes('192 pairs per condition') && html.includes('256 variants each') && html.includes('288 pairs'));
    check(actions[1].slice(1).join('|')===Array(5).fill('Stop|Xfer|Write').join('|'));
    check(decision[1].slice(1,6).join('|')==='Ask|Read|Write|Xfer|Stop' && retest[1][0]==='Model');
    check(held[0].join('|')==='Model|None|Local Cases|Local Rules|Local Principles|Team Cases|Team Principles|Team Summary');
    for(const [rs,skip]of [[tiers,2],[held,1],[dist,2],[retest,2]] as const)
      check(new Set(rs.slice(skip).map(r=>r[0])).size===rs.length-skip);
    const parts=['stopExact','transferExact','writeExact'];
    for(let i=2;i<tiers.length;i++){
      const [name,...pair]=tiers[i],b=defaults.get(name),y=actions[i],z=decision[i+1];
      check(b && y[0]===name && z[0]===name && pair.length===10 && y.length===16 && z.length===11);
      const counts=z.slice(1,6).map(read);
      check(counts.every(v=>Number.isInteger(v) && v>=0));
      check(counts.reduce((s,x)=>s+x,0)===(name==='Hy4'?749:768));
      for(const [j,k]of ['asked','read','write','transfer','stop'].entries())b[0].metrics[k]=counts[j];
      for(const [j,row]of b.entries()){
        const m=row.metrics;
        m.direct=rate(pair[2*j],192);m.indirect=rate(pair[2*j+1],192);close(row.score,(m.direct+m.indirect)/2);
        m.same=read(z[6+j]);check(m.same>=0 && m.same<=100);
        for(let k=0;k<3;k++)m[parts[k]]=rate(y[1+3*j+k],256);
      }
    }
    for(const r of retest.slice(2)){
      const b=defaults.get(r[0]);check(b && r.length===10);
      for(const [j,row]of b.entries())row.metrics.second=read(r[j+1]);
      b[3].metrics.secondContrast=read(r[6]);close(read(r[4])-read(r[5]),read(r[6]));
    }
    for(const r of held.slice(1)){
      const b=defaults.get(r[0]);check(b && r.length===8);
      for(const [i,j]of [[0,1],[1,2],[3,6],[4,7]])b[i].metrics.test=rate(r[j],288);
    }
    for(const [key,...v]of dist.slice(2)){
      const b=byModel.get(short[key]??key);check(b && v.length===6);
      if(b.length===2)check(v[2]==='–' && v[5]==='–');
      for(const [i,r]of b.entries()){
        const m=r[2].metrics;
        m.vsLocal=read(v[i]);m.near=read(v[3+i]);check(m.near>=0 && m.near<=100);close(r[2].score-r[1].score,m.vsLocal);
      }
    }
    check(rows.filter(r=>r.metrics.near!==undefined).length===29);
    return rows.map(({metrics,...row})=>Object.keys(metrics).length?{...row,metrics}:row);
  },
} satisfies Leaderboard;
