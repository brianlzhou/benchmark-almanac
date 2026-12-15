import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';
const feed='https://arxiv.org/html/2612.15526';
function check(ok:unknown):asserts ok{if(!ok)throw Error('VAIA Finance Readiness paper changed');}
function read(s:string){check(/^\d+\.\d$/.test(s) && Number(s)<=100);return Number(s);}
export default {
  benchmark:'vaia-finance-readiness',url:feed+'#S6.T5',feed,terms:PAPER_TERMS,static:'paper',
  headline:'The overall score is the unweighted mean of 1,194 instance scores on a 0 to 100 scale. The authors use automatic checks and a GPT-OSS 120B judge.',
  parts:{content:{name:'Content generation',group:'Category'},dcf:{name:'Discounted cash flow',group:'Computation'},lbo:{name:'Leveraged buyout',group:'Computation'}},
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('VAIA Finance Readiness Benchmark') && html.includes('1,194') && html.includes('GPT-OSS 120B'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const cat=get('S4.T1'),access=get('S5.T3'),all=get('S6.T5'),writing=get('S6.T7'),calc=get('S6.T9');
    check(cat.length===9 && cat[8][1]==='1,194' && cat.slice(1,-1).reduce((s,r)=>s+Number(r[1]),0)===1194);
    check(all[0].join('|')==='Rank|Model|Avg. Score' && access[0].join('|')==='Model|Provider|Access|Rationale');
    check(writing[0].join('|')==='Model|Avg. Score' && calc[0].join('|')==='Model|DCF|LBO');
    check([all,access,writing,calc].every(t=>t.length===11));
    const rows:LeaderboardRow[]=[],seen=new Set<string>();
    for(const [i,[rank,model,value]]of all.slice(1).entries()){
      check(Number(rank)===i+1 && model && !seen.has(model));seen.add(model);
      const w=writing.find(r=>r[0]===model),c=calc.find(r=>r[0]===model),a=access.find(r=>r[0]===model);
      check(w && c && a && ['Open','Closed'].includes(a[2]));
      const score=read(value);check(!i || score<=rows[i-1].score);
      rows.push({model,score,open:a[2]==='Open',metrics:{content:read(w[1]),dcf:read(c[1]),lbo:read(c[2])}});
    }
    check(rows.filter(r=>r.open).length===5);
    return rows;
  },
} satisfies Leaderboard;
