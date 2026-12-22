// Each org names the model maker. The same maker appears under different harnesses.
import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchJson } from '../lib/util.ts';

const site='https://www.robot-daily-exam.com/';
const feed=site+'data/leaderboard.json';
const scenes=['home','office','library','hospital','restaurant','supermarket'];
const modes=['motors','nav'] as const;
type Mode=typeof modes[number];
type PerMode<T>=Record<Mode,T>;
interface Board {
  provisional:boolean;asOf:string;daysPerExam:number;requestsPerDay:number;modes:string[];scenes:string[];
  models:{id:string;name:string;harness:string}[];
  results:Record<string,Record<string,PerMode<{score:number[];done:number[]}>>>;
}
interface Execution {
  asOf:string;currency:string;usdToCny:number;daysPerModelMode:number;
  modelCosts:Record<string,PerMode<number>&{label:string}>;
  modelExecutionMinutes:Record<string,PerMode<{wall:number;robot:number}>>;
  totalOutputTokens:Record<string,PerMode<number>>;
}
// arXiv 2612.15352, Tables 3–4. Only the original Codex rows have these additional measures.
// The digest covers all 60 daily score and completion pairs, cost, mode, model and harness.
const paper:Record<string,{digest:string;low:number;high:number;gain:number;drops:number;perCompletion:number}>={
  "gpt-6.2-astra/motors": {
    "low": 27.7,
    "high": 35.9,
    "digest": "f9a92cdc970ebadb9982206ef83217913587e45db2f91fd59983a12b199e5954",
    "gain": 5.7,
    "drops": 0.239,
    "perCompletion": 7.96
  },
  "gpt-6.2-astra/nav": {
    "low": 37.3,
    "high": 50.9,
    "digest": "656a7fe848ea29357209cbd1d83ee4808431f8e813e67f727becc494ad977d42",
    "gain": 5.1,
    "drops": 0.158,
    "perCompletion": 3.91
  },
  "gpt-6.2-sol/motors": {
    "low": 26.8,
    "high": 36.4,
    "digest": "b91edc3b9be759c5f69379ad0cd38ed1e309039bd300bb59a5b748d62b476315",
    "gain": 2.2,
    "drops": 0.253,
    "perCompletion": 3.28
  },
  "gpt-6.2-sol/nav": {
    "low": 30.8,
    "high": 41.5,
    "digest": "7fd6931a0be89edbf40302acfa12376c49c70dcfe9d0b3c931826ad4c6f402a5",
    "gain": 1.8,
    "drops": 0.203,
    "perCompletion": 2.68
  },
  "deepseek-v4.1-flash/motors": {
    "low": 2.0,
    "high": 4.8,
    "digest": "78ed65a988ffc032ee5818656bff9bbbfb7a41c0bae1c8665f5b5999e2b5ee31",
    "gain": 2.4,
    "drops": 0.368,
    "perCompletion": 2.51
  },
  "deepseek-v4.1-flash/nav": {
    "low": 9.7,
    "high": 16.0,
    "digest": "f148da76ebf2ff6613360c74288558d373a4704e6d6229f89945cacc2630cecd",
    "gain": 0.8,
    "drops": 0.254,
    "perCompletion": 0.47
  },
  "kimi-k3.1-pro/motors": {
    "low": 4.5,
    "high": 9.1,
    "digest": "b527c0ac7ca36505894c911d462f386dec2954003ced5ee86ee79317da4f01c3",
    "gain": 6.1,
    "drops": 0.412,
    "perCompletion": 7.6
  },
  "kimi-k3.1-pro/nav": {
    "low": 11.2,
    "high": 18.3,
    "digest": "920826e9d39bd9955ac27a5b5dd1ee5fb62a2a63493ba53800d8405cc87ffaa8",
    "gain": -3.9,
    "drops": 0.23,
    "perCompletion": 2.6
  },
  "qwen4-max/motors": {
    "low": 1.8,
    "high": 5.9,
    "digest": "77cd7242d1f9969518214c79292f2f12314e093e3695d8bf3ea205f723d1fbac",
    "gain": 1.9,
    "drops": 0.331,
    "perCompletion": 8.64
  },
  "qwen4-max/nav": {
    "low": 5.9,
    "high": 10.9,
    "digest": "7a6d3b431a29a09765d424ad226b0e823a056e2a7fe93447806bd2e5333e4b8f",
    "gain": -0.3,
    "drops": 0.233,
    "perCompletion": 3.3
  },
  "kimi-k3/motors": {
    "low": 0.6,
    "high": 2.6,
    "digest": "d40339999d376f1df594ef0c166fb75556e63d801dbdfeedfb10449300681a43",
    "gain": -0.6,
    "drops": 0.381,
    "perCompletion": 117.49
  },
  "kimi-k3/nav": {
    "low": 4.9,
    "high": 9.5,
    "digest": "a70ba643e15313a7ca6dbc6fc6cffc61f3e10c8566acc5f4b74f1785a070debf",
    "gain": 2.7,
    "drops": 0.174,
    "perCompletion": 26.37
  },
  "qwen3.8-27b/motors": {
    "low": 0.0,
    "high": 0.8,
    "digest": "af9e1bea0f98818ffeb842d296375af51e5d8193e8b397e3805b4d8b4db15445",
    "gain": -0.6,
    "drops": 0.444,
    "perCompletion": 300.62
  },
  "qwen3.8-27b/nav": {
    "low": 1.8,
    "high": 4.7,
    "digest": "e5d8c2cf5748dee3cad2dfba066ddc1e234125fe2ee839bb8fa69fb70ff64042",
    "gain": 1.0,
    "drops": 0.268,
    "perCompletion": 21.13
  },
  "qwen3.8-flash/motors": {
    "low": 0.2,
    "high": 1.4,
    "digest": "9130695eb46db77f9d538387403140eb0c6478798668ae5eb4a07c304c98fbe1",
    "gain": -0.3,
    "drops": 0.383,
    "perCompletion": 16.9
  },
  "qwen3.8-flash/nav": {
    "low": 4.8,
    "high": 9.1,
    "digest": "1d0dfae7ecfe9d3d0119eab247ed52a2de1d98a01c95598f0179cabb65d1d30e",
    "gain": 0.8,
    "drops": 0.259,
    "perCompletion": 1.52
  }
};
const days=Array.from({length:10},(_,i)=>i+1);
const parts:Record<string,BoardPart>={};
const stats:Record<string,BoardStat>={
  completed:{name:'Completed subtasks out of 600',unit:'count',better:'higher'},
  gain:{name:'Days 6–10 minus days 1–5 in percentage points',unit:'score',better:'higher'},
  drops:{name:'Drops per pick',unit:'score',better:'lower'},
  perCompletion:{name:'API cost per completed subtask',unit:'usd',better:'lower'},
  usdDay:{name:'API cost per workday',unit:'usd',better:'lower'},
  cnyDay:{name:'API cost per workday in yuan',unit:'cny',better:'lower'},
  wall:{name:'Wall time per workday',unit:'minutes',better:'lower'},
  robot:{name:'Robot time per workday',unit:'minutes',better:'lower'},
  output:{name:'Output tokens over 60 workdays',unit:'tokens',better:'lower'},
};
for(const d of days) parts['day'+d]={name:'Day '+d,group:'Day across workplaces'};
for(const scene of scenes) {
  const name=scene[0].toUpperCase()+scene.slice(1);
  parts[scene]={name,group:'Workplace'};
  for(const d of days) {
    parts[scene+d]={name:name+' day '+d,group:name};
    stats[scene+d+'Done']={name:name+' day '+d+' completed subtasks',unit:'count',better:'higher'};
  }
}
const avg=(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length;
const display=(v:number)=>Math.round(v*10+1e-9)/10;
function check(ok:unknown):asserts ok {if(!ok)throw Error('Robot Daily Exam aggregate changed');}
export default {
  benchmark:'robot-daily-exam',url:site+'#leaderboard',feed,
  terms:'The authors publish the official daily scores and execution totals as public JSON. The community submission feed is separate.',
  headline:'The physical score weights six workplaces equally. Each workplace averages ten days. Motors and nav are separate settings. The unit for cost is one simulated workday.',
  reference:['Codex'],harnesses:'system',
  chart:{title:'Score against cost and latency',x:{key:'usdDay',label:'API cost of one day',unit:'$',better:'lower'},
    y:{key:'score',label:'Physical score',unit:'%',better:'higher'},
    note:'The authors estimate daily API cost from list prices and actual usage. Compare entries within one control mode.'},
  parts,stats,exactMetrics:['wall','robot','output','cnyDay'],
  async fetch() {
    const b=await fetchJson<Board>(feed), ex=await fetchJson<Execution>(site+'data/execution.json');
    check(!b.provisional && b.asOf===ex.asOf && /^\d{4}-\d\d-\d\d$/.test(b.asOf));
    check(b.daysPerExam===10 && b.requestsPerDay===10 && ex.daysPerModelMode===60);
    check(ex.currency==='CNY' && Number.isFinite(ex.usdToCny) && ex.usdToCny>0);
    check(b.scenes.length===6 && scenes.every(s=>b.scenes.includes(s)) && b.modes.length===2 && modes.every(k=>b.modes.includes(k)));
    check(b.models.length>=(b.asOf>='2026-12-19'?20:18) && Object.keys(b.results).length===b.models.length);
    const seen=new Set<string>(), labels=new Set<string>(), rows:LeaderboardRow[]=[];
    for(const entry of b.models) {
      const {id,name:model,harness}=entry;
      const label=JSON.stringify([model,harness]);
      check(id && model && harness && !seen.has(id) && !labels.has(label));seen.add(id);labels.add(label);
      check(Object.keys(b.results[id]).length===6 && ex.modelCosts[id].label===id);
      // Both captures have the same 120 Astra scene days, costs and timings, with
      // no output tokens. Pin each dated payload so a partial rollback fails.
      const missingTokens=id==='gpt-6.3-astra' && !Object.hasOwn(ex.totalOutputTokens,id);
      if(missingTokens) {
        check(model==='GPT-6.3 Astra' && harness==='Codex');
        const raw=JSON.stringify([b.asOf,entry,b.results[id],
          ex.modelCosts[id],ex.modelExecutionMinutes[id],ex.usdToCny]);
        const digest=createHash('sha256').update(raw).digest('hex');
        check(digest==='3e1136442bd822689707a9fb3a36caaf21e42a5f8dd61a23c225e99d7880c9f1' ||
          digest==='7cb5789809e4a735734fa5fa938632320c46c394e204672e234b4420e40e1203');
      }
      for(const mode of modes) {
        const daily=scenes.map(s=>b.results[id][s][mode]);
        const metrics:Record<string,number>={completed:0};
        for(const [i,day]of daily.entries()) {
          const scene=scenes[i];
          check(day.score.length===10 && day.score.every(x=>Number.isFinite(x)&&x>=0&&x<=100));
          check(day.done.length===10 && day.done.every(x=>Number.isInteger(x)&&x>=0&&x<=10));
          metrics[scene]=display(avg(day.score));
          for(const d of days) {
            metrics[scene+d]=day.score[d-1];
            metrics[scene+d+'Done']=day.done[d-1];
            metrics.completed+=day.done[d-1];
          }
        }
        for(const d of days)metrics['day'+d]=display(avg(daily.map(x=>x.score[d-1])));
        const score=display(avg(daily.map(x=>avg(x.score))));
        const cny=ex.modelCosts[id][mode],cost=Number((cny/ex.usdToCny).toFixed(2));
        const {wall,robot}=ex.modelExecutionMinutes[id][mode];
        check([cost,cny,wall,robot].every(x=>Number.isFinite(x)&&x>0));
        Object.assign(metrics,{usdDay:cost,cnyDay:cny,wall,robot});
        if(!missingTokens) {
          const output=ex.totalOutputTokens[id][mode];
          check(Number.isInteger(output) && output>0);
          metrics.output=output;
        }
        const row:LeaderboardRow={model,score,harness,setting:mode,cost,metrics};
        const extra=paper[id+'/'+mode];
        if(extra && harness==='Codex') {
          const raw=JSON.stringify([model,harness,mode,cny,ex.usdToCny,daily.map(x=>[x.score,x.done])]);
          if(createHash('sha256').update(raw).digest('hex')===extra.digest) {
            const {low,high,gain,drops,perCompletion}=extra;
            Object.assign(row,{low,high});Object.assign(metrics,{gain,drops,perCompletion});
          }
        }
        rows.push(row);
      }
    }
    check(seen.has('gpt-6.3-astra') && rows.length>=32 && rows.filter(r=>r.metrics?.output!==undefined).length>=30);
    return rows;
  },
} satisfies Leaderboard;
