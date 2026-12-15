import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.11004';
const groups=['spkAud','spkVis','silAud','silVis'];
const keys=['aISR','aNQRR','backFIR','backSRR','speechFIR','speechSRR','vISR','vNQRR','visualFIR','visualSRR','ttr','bir','prr','sprr'];
const labels=[
  'Audio interruption success','New query response after audio interruption',
  'False interruption on user backchannel','Spurious response to user backchannel',
  'False interruption on background speech','Spurious response to background speech',
  'Visual interruption success','New query response after visual interruption',
  'False interruption without visual cue','Spurious response without visual cue',
  'Turn taking','Barge-in during a pause','Proactive response to visual cue','Spurious proactive response',
];
const stats:Record<string,BoardStat>={};
for(const [i,k]of keys.entries()) stats[k]={name:labels[i],unit:'%',better:[0,1,6,7,10,12].includes(i)?'higher':'lower'};
function check(ok:unknown):asserts ok{if(!ok)throw Error('AV-DuplexBench paper changed');}
function read(s:string){check(/^\d{1,3}\.\d$/.test(s) && Number(s)<=100);return Number(s);}
function hm(a:number,b:number){return a+b===0?0:2*a*b/(a+b);}
function mean(a:number[]){return a.reduce((s,x)=>s+x,0)/a.length;}
export default {
  benchmark:'av-duplexbench',url:feed+'#S4.T4',feed,terms:PAPER_TERMS,static:'paper',
  headline:'The Overall Interaction Score averages four harmonic means on a 0 to 100 scale. Each group balances changing and preserving behavior. Eligible clips vary by model.',
  parts:{
    spkAud:{name:'Speaking, audio cue',unit:'score'},spkVis:{name:'Speaking, visual cue',unit:'score'},
    silAud:{name:'Silent, audio cue',unit:'score'},silVis:{name:'Silent, visual cue',unit:'score'},
  },stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('AV-DuplexBench') && html.includes('845') && html.includes('vLLM-Omni'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const tasks=get('S4.T3'),total=get('S4.T4');
    check(tasks.length===18 && total.length===17 && total[0].length===6 && total[0][5]==='OIS');
    check(tasks[0].join('|')==='Model|Audio Interruption|User Backchannel|Background Speech|Visual Interruption|Visual Non-Interruption|Normal Turn Transition|Pause Handling|Visual Proactive Response|Visual Non-Response');
    check(tasks[1].map(s=>s.split(' ')[0]).join(' ')==='ISR NQRR FIR SRR FIR SRR ISR NQRR FIR SRR TTR BIR PRR SPRR');
    for(const [i,label]of ['SpkAud','SpkVis','SilAud','SilVis'].entries())check(total[0][i+1].replace(/[^A-Za-z]/g,'').replace('mathbf','').replace('times','')===label);
    const rows:LeaderboardRow[]=[],seen=new Set<string>();
    for(let i=1;i<total.length;i++){
      const a=tasks[i+1],b=total[i];
      if(i===1||i===6||i===11){
        check(a.length===1 && a[0]===b[0] && a[0].includes(i===1?'Open-Source Cascaded':i===6?'Open-Source End-to-End':'Closed-Source Audio-Visual Interaction APIs'));
        continue;
      }
      const model=a[0];
      check(model && !seen.has(model) && a.length===15 && b.length===6);
      check(b[0]===(model==='Qwen3.8-Omni-Flash-Realtime'?'Qwen3.8-Omni-Flash':model));
      seen.add(model);
      const v=a.slice(1).map(read),g=b.slice(1,-1).map(read),score=read(b[5]);
      const calibrated=[
        hm(mean(v.slice(0,2)),100-mean(v.slice(2,6))),hm(mean(v.slice(6,8)),100-mean(v.slice(8,10))),
        hm(v[10],100-v[11]),hm(v[12],100-v[13]),
      ];
      // The authors print one decimal place. Group rounding alone can shift the average by 0.05.
      check(g.every((n,j)=>Math.abs(n-calibrated[j])<0.0501));
      check(Math.abs(mean(calibrated)-score)<0.0501 && Math.abs(mean(g)-score)<0.1001);
      const setting=i>11?'API':i>6?'End-to-end':model==='MiniCPM-o 2.6'?'Cascaded':'Cascaded with vLLM-Omni turn control';
      const metrics=Object.fromEntries([...keys,...groups].map((k,j)=>[k,j<14?v[j]:g[j-14]]));
      rows.push({model,setting,score,open:i<11,metrics});
    }
    check(rows.length===13 && rows.filter(r=>r.setting?.includes('vLLM-Omni')).map(r=>r.model).join('|')==='Qwen3-Omni|JoyAI-VL-Interaction|AURA');
    return rows;
  },
} satisfies Leaderboard;
