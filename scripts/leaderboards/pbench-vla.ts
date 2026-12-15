import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const site='https://pbench-team.github.io/PrototypeBench/';
const tasks=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3'];
const scenes=['Grid','Sorting','Sorting','Toaster','Toaster','Toaster','Microwave','Microwave','Microwave'];
const parts:Record<string,BoardPart>={},stats:Record<string,BoardStat>={
  real:{name:'Physical credit out of 27',unit:'score',better:'higher'},
  sim:{name:'Simulated credit out of 27',unit:'score',better:'higher'},
  simulation:{name:'Normalized simulation credit',unit:'%',better:'higher'},
  delta:{name:'Simulation minus physical credit in percentage points',unit:'score'},
};
for(const [i,task]of tasks.entries()){
  const name=task+' '+scenes[i];
  parts['real'+i]={name:name+' out of 3',unit:'score',group:'Physical tasks'};
  parts['sim'+i]={name:name+' out of 3',unit:'score',group:'Simulated tasks'};
  stats['delta'+i]={name:name+' simulation minus physical credit',unit:'score'};
}
// Table 6 uses five extra repetitions on a subset of tasks. Keep that experiment separate.
const repeat:Record<string,Record<string,number>>={
  "[\"π0.5\",54.26,2,3,1.65,2.375,0.875,0.25,2.4,1,1.1]": {
    "repeat0": 1.0,
    "repeat0Sd": 0.0,
    "repeat3": 0.9375,
    "repeat3Sd": 0.1398,
    "repeat4": 0.225,
    "repeat4Sd": 0.1046,
    "repeat6": 0.86,
    "repeat6Sd": 0.0548,
    "repeat7": 0.5,
    "repeat7Sd": 0.0
  },
  "[\"Xiaomi-Robotics-0\",64.44,2.5,2.25,1.8,2.625,1,1.125,3,1.7,1.4]": {
    "repeat0": 1.0,
    "repeat0Sd": 0.0,
    "repeat3": 0.75,
    "repeat3Sd": 0.3423,
    "repeat4": 0.25,
    "repeat4Sd": 0.0,
    "repeat6": 0.96,
    "repeat6Sd": 0.0548,
    "repeat7": 0.6,
    "repeat7Sd": 0.0
  }
};
for(const i of [0,3,4,6,7])stats['repeat'+i]={name:tasks[i]+' mean credit over five additional trials',unit:'score',better:'higher'};
function check(ok:unknown):asserts ok {if(!ok)throw Error('PBench-VLA v1 table changed');}
function decimal(x:string) {check(/^[+−-]?\d+\.\d+$/.test(x));return Number(x.replace('−','-'));}
function difference(x:string){
  const m=/^(\d+\.\d+)%? \(([+−-]?\d+\.\d+)\)$/.exec(x);check(m);
  return [decimal(m[1]),decimal(m[2])];
}
export default {
  benchmark:'pbench-vla',url:site+'#vla-results',feed:site,static:'paper',
  terms:'The authors publish the physical and simulation result tables from their article on the PrototypeBench site.',
  headline:'The headline is physical credit over nine tasks with three rounds each, divided by 27. The separate simulation scores average five seeds.',
  parts,stats,
  async fetch(){
    const html=(await fetchText(site)).replaceAll('&pi;','π').replaceAll('&minus;','−').replaceAll('&Delta;','Δ');check(html.includes('PBench-VLA') && html.includes('135 trials') && html.includes('675 trials'));
    const all=tables(html).map(t=>t.map(row=>row.map(c=>c.text)));
    const find=(name:string)=>{const a=all.filter(t=>t.some(row=>row[0]===name));check(a.length===1);return a[0];};
    const overview=find('Policy'),real=find('Total / 27'),sim=find('Sim Avg. Total / 27');
    check(overview.length===6 && overview[0].join('|')==='Policy|Real / 27|Sim Avg. / 27|Real (%)|Sim (%)|Δ (Sim − Real, pp)');
    check([real,sim].every(t=>t.length===12 && t[0].length===7 && t[0][0]==='Task' && t[0][1]==='Scene' && t.slice(1,10).every((r,i)=>r[0]===tasks[i] && r[1]===scenes[i] && r.length===7)));
    const rows:LeaderboardRow[]=[],seen=new Set<string>();
    for(const r of overview.slice(1)){
      const label=r[0],i=real[0].indexOf(label),j=sim[0].indexOf(label);
      check(label && !seen.has(label) && i>=2 && j>=2);seen.add(label);
      const model=label.replace(/^π /,'π');
      const [physical,virtual,score,simulation,delta]=r.slice(1).map(decimal);
      check(score>=0 && score<=100 && simulation>=0 && simulation<=100);
      check(Math.abs(100*physical/27-score)<0.0051 && Math.abs(100*virtual/27-simulation)<0.0071);
      check(Math.abs(simulation-score-delta)<0.011);
      const metrics:Record<string,number>={real:physical,sim:virtual,simulation,delta};
      let physicalSum=0,virtualSum=0;
      for(let k=0;k<9;k++){
        const p=decimal(real[k+1][i]),[v,d]=difference(sim[k+1][j]);
        check(p>=0 && p<=3 && v>=0 && v<=3 && Math.abs(v-p-d)<0.0011);
        metrics['real'+k]=p;metrics['sim'+k]=v;metrics['delta'+k]=d;
        physicalSum+=p;virtualSum+=v;
      }
      check(Math.abs(physicalSum-physical)<0.0001 && Math.abs(virtualSum-virtual)<0.0051);
      const [s,g]=difference(sim[11][j-1]),[v,d]=difference(sim[10][j-1]);
      check(s===simulation && g===delta && v===virtual && Math.abs(v-physical-d)<0.0011);
      check(decimal(real[10][i-1])===physical && decimal(real[11][i-1].replace('%',''))===score);
      const supplement=repeat[JSON.stringify([model,score,...tasks.map((_,k)=>metrics['real'+k])])];
      if(supplement)Object.assign(metrics,supplement);
      rows.push({model,score,setting:'50,000 fine-tuning steps',metrics});
    }
    return rows;
  },
} satisfies Leaderboard;
