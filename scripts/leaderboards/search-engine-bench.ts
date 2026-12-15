import type { Leaderboard, LeaderboardRow, BoardPart } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const site = 'https://search-engine-bench.github.io/leaderboard/';
type Entry = { id:string; name:string; model:string; agent:string; agent_version:string; effort:string; release_date:string };
type Task = { name:string; title:string; hardware:'cpu'|'gpu' };
type Trial = {
  entry:string; task:string; valid:boolean; score:number; cost_usd:number; agent_seconds:number; steps:number;
  tokens:Record<string,number|null>;
  configuration:{ agent:string; version:string; model:string; effort:string; provider:string };
};
type Results = {
  schema:number; entries:Entry[]; trials:Trial[]; tasks:Task[];
  cost_methodology:{ type:string; currency:string };
};
const stats = {
  runCost: {name:'Estimated cost for all 47 tasks', unit:'usd', better:'lower'},
  totalTokens:{name:'Total tokens, including cached input',unit:'tokens',better:'lower'},
  inputTokens:{name:'Input tokens',unit:'tokens',better:'lower'},
  outputTokens:{name:'Output tokens',unit:'tokens',better:'lower'},
  cacheWrites:{name:'Cache write tokens',unit:'tokens',better:'lower'},
  cacheReads:{name:'Cached input tokens',unit:'tokens',better:'lower'},
  reasoningTokens:{name:'Reasoning output tokens',unit:'tokens',better:'lower'},
  responses:{name:'Total responses',unit:'count',better:'lower'},
  agentSeconds:{name:'Total agent time',unit:'seconds',better:'lower'},
  steps:{name:'Total steps',unit:'count',better:'lower'},
} as const;
const tokenKeys = {
  totalTokens:'total_tokens',inputTokens:'input_tokens',outputTokens:'output_tokens',
  cacheWrites:'cache_write_input_tokens',cacheReads:'cached_input_tokens',
  reasoningTokens:'reasoning_output_tokens',responses:'response_count',
};
function check(condition: unknown): asserts condition {
  if (!condition) throw Error('Search-Engine Bench metadata or results changed');
}
function sum(xs:number[]) {
  check(xs.every(n=>Number.isFinite(n) && n>=0));
  return xs.reduce((a,b)=>a+b,0);
}
const board: Leaderboard = {
  benchmark:'search-engine-bench',url:site,feed:site,
  terms:'VectorSpaceLab publishes these aggregate results and downloadable numbers on its public leaderboard.',
  headline:'The score averages 47 tasks. Costs cover the whole run at the publisher’s estimated rates. A blend lists every model used across the 47 tasks.',
  harnesses:'system',costPer:'run',stats,
  aliases:{'DeepSeek V4.1 Flash 1017':'deepseek-v4-1-flash-1017'},
  chart:{
    title:'Search-Engine Bench · score and cost',
    x:{key:'cost',label:'Estimated cost for 47 tasks',unit:'$',better:'lower'},
    y:{key:'score',label:'Mean task score',unit:'%',better:'higher'},
    note:'The publisher estimates API costs from token use, including cache charges.',
  },
  async fetch() {
    const html = await fetchText(site);
    const data = [...html.matchAll(/<script type="application\/json" id="page-data">([\s\S]*?)<\/script>/g)];
    check(data.length===1 && html.includes('equal-weight task average'));
    const d = JSON.parse(data[0][1]) as Results;
    check(d.schema===1 && d.cost_methodology.currency==='USD' && d.cost_methodology.type==='estimated');
    const tasks = new Map(d.tasks.map(t=>[t.name,t]));
    check(tasks.size===47 && d.tasks.length===47 && d.entries.length>=18 && d.trials.length===47*d.entries.length);
    check(new Set(d.entries.map(e=>e.id)).size===d.entries.length);
    const parts:Record<string,BoardPart> = {
      cpu:{name:'CPU tasks',group:'Hardware'}, gpu:{name:'GPU tasks',group:'Hardware'},
    };
    for (const t of d.tasks) {
      check(/^[a-z0-9-]+$/.test(t.name) && t.title && ['cpu','gpu'].includes(t.hardware));
      parts['task_'+t.name.replaceAll('-','_')]={name:t.title.replace(' — Vectorless',' (vectorless)'),group:t.hardware.toUpperCase()+' tasks'};
    }
    const [header,...body] = tables(html).find(table=>table[0]?.[4]?.text.includes('Mean task score (%)')) ?? [];
    check(header && body.length===d.entries.length && header.length===9 && header[6].text==='Tasks' && header[8].text.startsWith('Cost'));
    const entries = new Map(d.entries.map(e=>[e.id,e]));
    const rows:LeaderboardRow[] = [];
    for (const cells of body) {
      check(cells.length===9);
      const path = cells[1].html.match(/href="(\/leaderboard\/entries\/([a-z0-9.-]+)\/)"/);
      check(path);
      const e = entries.get(path[2]); check(e); entries.delete(e.id);
      const [,label,gpu,agent,score,date,count,,cost] = cells.map(c=>c.text);
      // Release Date is the publisher's model date. These runs span multiple days.
      // LeaderboardRow.date is reserved for a run or submission date.
      check(label===e.name+' ('+e.effort+')' && agent===e.agent+' (v'+e.agent_version+')' && date===e.release_date);
      check(gpu && count==='47 / 47' && /^\d+\.\d$/.test(score) && /^\$[\d,]+\.\d\d$/.test(cost));
      const trials = d.trials.filter(t=>t.entry===e.id);
      check(trials.length===47 && new Set(trials.map(t=>t.task)).size===47);
      const providers = new Set<string>();
      const metrics:Record<string,number> = {};
      const models = [e.name];
      for (const t of trials) {
        const c = t.configuration;
        check(t.valid===true && tasks.has(t.task) && Number.isFinite(t.score) && t.score>=0 && t.score<=100);
        check(c.agent===e.agent && c.version===e.agent_version && c.effort===e.effort && c.provider);
        providers.add(c.provider);
        if (c.model!==e.model) {
          check(models.length===1 && c.model==='anthropic/claude-opus-5' && ['Claude Fable 5.2','Claude Opus 5.5'].includes(e.name));
          models.push('Claude Opus 5');
        }
        check(t.tokens.total_tokens===Number(t.tokens.input_tokens)+Number(t.tokens.output_tokens));
        metrics['task_'+t.task.replaceAll('-','_')]=t.score;
      }
      for (const h of ['cpu','gpu']) {
        const part=trials.filter(t=>tasks.get(t.task)?.hardware===h);
        check(part.length===(h==='cpu'?24:23));
        metrics[h]=sum(part.map(t=>t.score))/part.length;
      }
      for (const [key,field] of Object.entries(tokenKeys)) {
        const values=trials.map(t=>t.tokens[field]);
        if (['reasoningTokens','responses'].includes(key) && values.every(v=>v===null)) continue;
        check(values.every(v=>Number.isSafeInteger(v)));
        metrics[key]=sum(values as number[]);
      }
      metrics.steps=sum(trials.map(t=>t.steps));
      metrics.agentSeconds=sum(trials.map(t=>t.agent_seconds));
      metrics.runCost=Number(cost.replace(/[$,]/g,''));
      check(Math.abs(metrics.runCost-sum(trials.map(t=>t.cost_usd)))<=0.00501);
      check(Math.abs(Number(score)-sum(trials.map(t=>t.score))/47)<=0.05001);
      const setting = [e.effort, gpu, [...providers].sort().join(' + ')].join(' · ');
      rows.push({model:e.name,setting,harness:agent,score:Number(score),cost:metrics.runCost,metrics,
        link:new URL(path[1],site).href,...(models.length>1?{models}:{})});
    }
    check(!entries.size);
    board.parts=parts;
    board.exactMetrics=[...Object.keys(stats),...Object.keys(parts)];
    return rows;
  },
};
export default board;
