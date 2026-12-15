import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.12526';
const parts:Record<string,BoardPart>={},stats:Record<string,BoardStat>={};
function measure(k:string,name:string,time=false){
  stats[k]={name,unit:time?'seconds':'%',better:time?'lower':'higher'};
}
measure('precision','Atomic fact precision');measure('recall','Atomic fact recall');measure('rpd','Request processing delay',true);
const spans=['20–40','40–60','60–120','> 120'];
for(const [i,v]of spans.entries()){
  parts['length'+i]={name:v+' minutes',group:'Video length'};
  measure('delay'+i,'Delay for '+v+' minutes of video',true);
}
for(const k of ['8K','16K']){measure('f'+k,k+' context F1');measure('delay'+k,k+' context delay',true);}
const ablations={asr:'Speech transcript only',visual:'Vision only',dialogue:'Dialogue text only',self:'Self history without manager',
 reference:'Reference history with selective manager',empty:'No history or manager'};
for(const [code,label]of Object.entries(ablations)){
  measure(code+'F1',label+' F1');measure(code+'R',label+' recall');measure(code+'P',label+' precision');
}
for(const [code,label]of Object.entries({mixed:'Vision and transcript',asr:'Speech transcript only',visual:'Vision only',dialogue:'Dialogue text only'})){
  measure(code+'Speech',label+' · speech fact recall');measure(code+'Vision',label+' · visual fact recall');measure(code+'Both',label+' · recall on turns requiring both');
}
function check(ok:unknown):asserts ok{if(!ok)throw Error('StreamMT-Bench paper changed');}
function dec(s:string){
  const a=s.split(' ');check(a.length<=2 && a.every(v=>v===a[0]) && /^\d+(?:\.\d+)?$/.test(a[0]));return Number(a[0]);
}
const method=['Uniform','ReKV','STC-ReKV','Response-G1','StreamChat'];
export default {
  benchmark:'streammt-bench',url:feed+'#S3.T2',feed,terms:PAPER_TERMS,static:'paper',
  headline:'The authors average atomic fact F1 over 817 dialogues. Each model sees its own earlier responses. Delay runs from the question to the first generated token.',
  reference:['Uniform'],harnesses:'system',parts,stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('817') && html.includes('3,286') && html.includes('LongVA-7B-DPO') && html.includes('gemma-4-12B-it'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const t=get('S3.T2'),dur=get('A4.T11'),ctx=get('A4.T10'),hist=get('S4.T4'),mod=get('S4.T3'),facts=get('A4.T12');
    check(t.length===7 && t[0].join('|')==='|Qwen3.5-9B|Qwen3.8-27B|Gemma4-12B|Others');
    check(t[1].join('|')==='|Vision + ASR|Vision + ASR|Vision + Audio|Vision + ASR');
    check(t[2].join('|')==='Metric|'+'Unif.|ReKV|STC|R-G1|SC|'.repeat(3)+'SC|VST');
    check(t.slice(3).every((r,i)=>r.length===18 && r[0].startsWith(['Recall','Precision','F1','RPD'][i])));
    check(dur.length===16 && ctx.length===10 && hist.length===12 && mod.length===10 && facts.length===10);
    const rows:LeaderboardRow[]=[];
    for(let i=0;i<17;i++) {
      const group=Math.floor(i/5);
      const model=i===15?'LongVA-7B-DPO':i===16?'VST-7B':t[0][group+1];
      const harness=i===15?'StreamChat':i===16?undefined:method[i%5];
      const setting=t[1][group+1]+' · 4K · self history';
      const [recall,precision,score,rpd]=t.slice(3).map(r=>dec(r[i+1]));
      check(recall<=100 && precision<=100 && score<=100 && rpd>0);
      const metrics:Record<string,number>={recall,precision,rpd};
      const set=(key:string,r:string[])=>{check(r.length===3);[metrics[key+'R'],metrics[key+'P'],metrics[key+'F1']]=r.map(dec);};
      if(group<3 && (harness==='Uniform'||harness==='StreamChat')){
        const j=harness==='Uniform'?0:1;
        const durationIndex=1+group*5;check(dur[durationIndex][0]===model);
        for(let n=0;n<4;n++){
          const a=dur[durationIndex+1+n];check(a[0].startsWith(spans[n]));
          metrics['length'+n]=dec(a[1+j]);metrics['delay'+n]=dec(a[3+j]);
        }
        if(group!==1){
          const offset=group===0?2:6;check(ctx[offset][0]===model);
          for(const [n,k]of ['4K','8K','16K'].entries()){
            const a=ctx[offset+n+1];check(a[0]===k);
            const f=dec(a[1+2*j]),delay=dec(a[2+2*j]);
            if(k==='4K')check(f===score && delay===rpd);
            else{metrics['f'+k]=f;metrics['delay'+k]=delay;}
          }
        }
        if(group<2){
          const offset=group===0?2:7;check(hist[offset][0]===model);
          for(const [n,k]of ['main','self','reference','empty'].entries()){
            const line=hist[offset+1+n];check(line[0]===['Self / Selective','Self / None','Ref. / Selective','None / None'][n]);
            const values=line.slice(1+3*j,4+3*j);
            if(k==='main')check(values.map(dec).join('|')===[recall,precision,score].join('|'));
            else set(k,values);
          }
        }
        if(group===0){
          const offset=j?6:1;check(mod[offset][0]===harness && facts[offset][0]===harness);
          const variants=j?['mixed','asr','visual']:['mixed','asr','visual','dialogue'];
          for(const [n,k]of variants.entries()){
            const a=mod[offset+1+n],f=facts[offset+1+n];
            check(a[0]===f[0] && f[0]===['Vision + ASR','ASR only','Vision only','Dialogue text only'][n]);
            if(n===0)check(a.slice(1).map(dec).join('|')===[recall,precision,score].join('|'));
            else set(k,a.slice(1));
            [metrics[k+'Speech'],metrics[k+'Vision'],metrics[k+'Both']]=f.slice(1).map(dec);
          }
        }
      }
      rows.push({model,score,setting,metrics,...(harness?{harness}:{})});
    }
    return rows;
  },
} satisfies Leaderboard;
