import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed='https://arxiv.org/html/2612.11965';
const groups=['Beginner','Intermediate','Advanced','FHA','VA','USDA','Jumbo','DSCR'];
const parts:Record<string,BoardPart>={};
const stats:Record<string,BoardStat>={
  attempts:{name:'Case attempts',unit:'count'},totalCost:{name:'Approximate total API cost',unit:'usd',better:'lower'},
  perPass:{name:'Approximate cost per passing case',unit:'usd',better:'lower'},
  correct:{name:'Correct decisions',unit:'count'},decision:{name:'Decision accuracy',better:'higher',unit:'%'},
  allThree:{name:'Cases passing all three tries',better:'higher',unit:'%'},
  mean:{name:'Mean case score after caps',better:'higher',unit:'score'},
};
for(const [j,name]of groups.entries()){
  parts['pass'+j]={name,group:j<3?'Difficulty':'Loan program',unit:'%'};
  stats['mean'+j]={name:name+' mean case score',unit:'score',better:'higher'};
}
const labels=['Application-field accuracy','Source-citation correctness','Risk-flag selection','Income and conflict reconciliation','Readiness and conditions','Final decision with rationale'];
for(const [j,name]of labels.entries())stats['component'+j]={name,unit:'score',better:'higher'};
const decisions=['Approve','Suspend','Deny'];
for(const [j,g]of decisions.entries())for(const [k,p]of decisions.entries()){
  stats['gold'+j+'pred'+k]={name:'Reference '+g+', model '+p,unit:'count'};
}
function check(ok:unknown):asserts ok{if(!ok)throw Error('Mortgage-Bench paper changed');}
function money(s:string){check(/^\$\d+\.\d+$/.test(s));return Number(s.slice(1));}
function close(x:number,y:number){check(Math.abs(x-y)<0.051);}
function interval(s:string,percent:boolean){
  const m=(percent?/^(\d+(?:\.\d+)?)% \((\d+)–(\d+)%\)$/:/^(\d+\.\d+) \((\d+\.\d+)–(\d+\.\d+)\)$/).exec(s);
  check(m);
  const [value,low,high]=m.slice(1).map(Number);
  check(low<=value && value<=high && high<=(percent?100:1));return {value,low,high};
}
export default {
  benchmark:'mortgage-bench',url:feed+'#S6.T7',feed,terms:PAPER_TERMS,static:'paper',
  headline:'An attempt passes at 0.80 after score caps. The authors use 150 cases and give 95% intervals when available. Cost is approximate API spend per attempt, calculated from the reported total.',
  parts,stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('Mortgage-Bench') && html.includes('150 cases') && html.includes('October 15, 2026') && html.includes('4,000'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const setup=get('S5.T6'),series=[get('S6.T7'),get('S6.T8'),get('S6.T9')];
    const byGroup=[get('S6.T10'),get('S6.T11')],component=[get('Ax1.T1'),get('Ax1.T3')],confusion=[get('Ax1.T2'),get('Ax1.T4')],rerun=get('Ax1.T5');
    check(setup.length===8 && setup[0].at(-1)==='Run date' && setup[2][2].includes('no dated snapshot'));
    check(series.map(t=>t.length).join('|')==='8|4|5' && series.every(t=>t[0][2].startsWith('Pass rate, S ≥ 0.80')));
    check(series[0][5][0]==='Document heuristic' && series[2][4][0].includes('Standard prompt'));
    check(byGroup[0].length===4 && byGroup[1].length===6 && rerun.length===9);
    check(component.every(t=>t.length===8) && confusion[0].length===13 && confusion[1].length===10);
    const rows:LeaderboardRow[]=[];
    for(const [i,table]of series.entries()){
      for(let j=1;j<=(i?3:4);j++){
        const r=table[j],name=r[0],h=setup[i?4+j:j];
        check(h[0]===name && r.length===6);
        const mean=interval(r[1],false);
        const trials=i?3:1,attempts=trials*150,totalCost=money(r[i?5:4]);
        const m:Record<string,number>={attempts,totalCost,mean:mean.value,meanLow:mean.low,meanHigh:mean.high};
        const model=['GPT-4o','Gemini 2.5 Flash'].includes(name)?name+' (snapshot unspecified)':name;
        let setting=['Original · 1 attempt','Standard · 3 attempts','Rules · 3 attempts'][i];
        check(['Temperature 0','Temperature not supported'].includes(h[3]));
        if(h[3]==='Temperature 0')setting+=' · temperature 0';
        const run=/^(August|October) (\d+)(–8)?, 2026, /.exec(h[4]);check(run);
        let date:string|undefined;
        if(i===2){date='2026-10-15';if(model==='Claude Sonnet 5.5')setting+=' · 4,000 token limit';}
        else if(run[3]){check(name==='GPT-5.6 Luna' && i===1 && run[2]==='7');setting+=' · Oct 7–8';}
        else date='2026-'+(run[1]==='October'?'10':'08')+'-'+run[2].padStart(2,'0');
        const row:LeaderboardRow={model,setting,score:0,date,trials,cost:totalCost/attempts,metrics:m};
        if(r[2]==='0.0%')check(i!==0 && model==='Gemini 3.8 Flash');
        else{const x=interval(r[2],true);row.score=x.value;row.low=x.low;row.high=x.high;}
        if(!i){
          const d=/^(\d+) \/ 150 \((\d+\.\d+)%\)$/.exec(r[3]);check(d);
          m.correct=Number(d[1]);m.decision=Number(d[2]);m.perPass=money(r[5]);
          if(j===1){
            const grouped=byGroup.flatMap(t=>t.slice(1));
            for(const [g,b]of grouped.entries()){
              check(b[0]===groups[g] && Number(b[1])===(g<3?50:30));
              const x=interval(b[3],true);
              m['mean'+g]=Number(b[2]);m['pass'+g]=x.value;m['pass'+g+'Low']=x.low;m['pass'+g+'High']=x.high;
            }
          }
        }else{
          const d=/^(\d+\.\d+)% \((\d+)\/450\)$/.exec(r[3]);check(d);
          m.decision=Number(d[1]);m.correct=Number(d[2]);
          if(r[4]==='0.0%'){check(name==='Gemini 3.8 Flash');m.allThree=0;}
          else{
            const x=/^(\d+\.\d+)% \((\d+)\/150\)$/.exec(r[4]);check(x);
            m.allThree=Number(x[1]);close(m.allThree,Number(x[2])*100/150);
          }
          check(m.allThree<=row.score);
          const c=component[i-1],v=confusion[i-1];
          check(c[0][j]===name && c[7][j]===d[1]+'%' && v[0].slice(2,-1).join('|')===decisions.join('|'));
          for(const [k,label]of labels.entries()){
            check(c[k+1][0].startsWith(label) && /^\d\.\d{3}$/.test(c[k+1][j]));
            m['component'+k]=Number(c[k+1][j]);check(m['component'+k]<=1);
          }
          const p=v.findIndex(a=>a[0]===name);check(p>0);
          let correct=0;
          for(let q=0;q<3;q++){
            const entry=v[p+q],numbers=entry.slice(2,5).map(Number);
            check(entry[1]===decisions[q] && numbers.every(x=>Number.isInteger(x) && x>=0));
            check(numbers.reduce((s,x)=>s+x,0)===Number(entry[5]) && Number(entry[5])===[150,180,120][q]);
            correct+=numbers[q];
            for(const [b,x]of numbers.entries())m['gold'+q+'pred'+b]=x;
          }
          check(correct===m.correct);
          if(i===1){
            check(rerun[0][j]===name);
            for(const [g,label]of groups.entries()){
              const b=rerun[g+1],x=/^(\d+\.\d+) \/ (\d+)%$/.exec(b[j]);check(x && b[0]===label);
              m['mean'+g]=Number(x[1]);m['pass'+g]=Number(x[2]);
            }
          }
        }
        close(m.decision,m.correct*100/attempts);check(row.score<=m.decision);
        rows.push(row);
      }
    }
    check(rows.length===10 && new Set(rows.map(r=>r.model)).size===6);
    return rows;
  },
} satisfies Leaderboard;
