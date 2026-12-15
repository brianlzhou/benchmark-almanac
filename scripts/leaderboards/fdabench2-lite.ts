// The submission guide uses open_source for agent code, so it cannot label model weights.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
const site='https://fdabench.github.io/FDABench2/';
const data=site+'data/leaderboard.json';
const columns=['acc1','acc3','tool3','cold','use','lg','gap','new','recur','retain','joint','acc_exp','usd_per_solve'];
type Line={id:string;model:string;agent:string;memory:string;team:string;date:string;tier:string;status:string;metrics:Record<string,number>};
function check(ok:unknown):asserts ok {if(!ok) throw Error('FDABench2-Lite leaderboard changed');}
export default {
  benchmark:'fdabench2-lite',url:site,feed:data,
  terms:'The maintainers publish scored Lite submissions and aggregate metrics in the leaderboard JSON.',
  headline:'Accuracy with experience averages third-query accuracy, relevant-experience accuracy and post-change accuracy. The site reports fractions. Each rate here is a percentage.',
  reference:['Codex CLI'],harnesses:'system',
  parts:{
    acc1:{name:'First query',group:'Procedural reuse'},
    acc3:{name:'Third query',group:'Procedural reuse'},
    cold:{name:'Without experience',group:'Data space understanding'},
    use:{name:'With relevant experience',group:'Data space understanding'},
    new:{name:'After the change',group:'Data space changes'},
    retain:{name:'Before the change',group:'Data space changes'},
  },
  stats:{
    tool3:{name:'Tool calls on query three relative to query one',unit:'score',better:'lower'},
    lg:{name:'Learning gain in percentage points',unit:'score',better:'higher'},
    gap:{name:'Share of oracle gain recovered',unit:'score',better:'higher'},
    recur:{name:'Outdated knowledge after the change',unit:'%',better:'lower'},
    joint:{name:'Change tests with all queries correct',unit:'%',better:'higher'},
    usdPerSolve:{name:'List price per solved query',unit:'usd',better:'lower'},
  },
  async fetch() {
    const source=JSON.parse(await fetchText(data)) as {metrics:string[];rows:Line[]};
    check(source.metrics.join('|')===columns.join('|'));
    const seen=new Set<string>(),rows:LeaderboardRow[]=[];
    for(const r of source.rows) {
      if(r.tier!=='lite' || r.status!=='scored')continue;
      check(r.id && r.model && r.memory && r.agent && r.team && r.id.startsWith(r.date+'_') && /^\d{4}-\d\d-\d\d$/.test(r.date));
      const key=JSON.stringify([r.model,r.agent,r.memory,r.date]);
      check(!seen.has(key));seen.add(key);
      const m=r.metrics;
      check(Object.keys(m).length===columns.length && columns.every(k=>Number.isFinite(m[k])));
      check(m.tool3>=0 && m.usd_per_solve>=0 && Math.abs((m.acc3+m.use+m.new)/3-m.acc_exp)<0.01001);
      const percent=(key:string)=>{check(m[key]>=0 && m[key]<=1);return Number((m[key]*100).toFixed(8))};
      rows.push({model:r.model,score:percent('acc_exp'),harness:r.agent,setting:r.memory,date:r.date,submitter:r.team,
        metrics:{acc1:percent('acc1'),acc3:percent('acc3'),tool3:m.tool3,cold:percent('cold'),use:percent('use'),
          lg:Number((100*m.lg).toFixed(8)),gap:m.gap,new:percent('new'),recur:percent('recur'),retain:percent('retain'),
          joint:percent('joint'),usdPerSolve:m.usd_per_solve}});
    }
    check(rows.length>=13);
    return rows;
  },
} satisfies Leaderboard;
