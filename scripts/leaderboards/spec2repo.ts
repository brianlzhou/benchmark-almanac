import type { Leaderboard, LeaderboardRow, BoardPart } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://openenvision.github.io/Spec2Repo/static/js/data.js';
const langs:Record<string,string> = {python:'Python',typescript:'TypeScript',rust:'Rust',java:'Java',go:'Go'};
type Config = { model:string; key:string; group:string; scaffold:string; fcr:number; pass:number; resolved:number; almost:number;
  cost:number; tokens:number; calls:number; lang:Record<string,number> };
type Task = { name:string; lang:string; tests:number; caps:number; fcr:number[]; resolved:number };
// The website reproduces Tables 3 and 12. The values below come from the same paper,
// https://arxiv.org/html/2612.13254v2, Tables 4, 9, 10 and 15. Join on model and scaffold.
// Columns: FCR, 95% endpoints, median steps, output (K), test commands, runs passing >=95%
// of tests, unresolved share among these, test pass rates for Python, TypeScript, Rust, Java, Go.
const appendix:Record<string,number[]> = {
  "Claude Opus 5 / mini-swe-agent": [73.2, 69.5, 76.8, 60.0, 171.0, 18.0, 89.0, 85.4, 95.2, 83.8, 92.8, 90.2, 92.9],
  "GPT 5.6 Sol / mini-swe-agent": [66.6, 62.8, 70.4, 25.0, 28.0, 5.0, 71.0, 84.5, 92.7, 90.4, 86.6, 89.8, 68.1],
  "Qwen 3.8 Max / mini-swe-agent": [59.7, 56.2, 63.2, 130.0, 270.0, 45.0, 46.0, 87.0, 89.5, 84.3, 86.7, 82.9, 82.1],
  "Kimi K3 / mini-swe-agent": [54.3, 50.1, 58.5, 49.0, 117.0, 12.5, 38.0, 89.5, 82.8, 86.0, 70.5, 76.2, 81.6],
  "DeepSeek V4 Pro / mini-swe-agent": [49.4, 45.0, 53.7, 142.5, 160.0, 12.5, 33.0, 84.8, 83.2, 88.0, 61.4, 71.1, 70.1],
  "GLM 5.3 / mini-swe-agent": [46.8, 42.2, 51.5, 86.0, 136.0, 24.0, 29.0, 79.3, 79.9, 70.7, 54.5, 78.9, 74.6],
  "Claude Opus 5 / Claude Code": [72.0, 68.3, 75.7, 63.5, 163.0, 15.0, 88.0, 85.2, 93.9, 94.0, 89.0, 85.4, 91.5],
  "GPT 5.6 Sol / Codex": [66.0, 62.1, 69.8, 28.0, 35.0, 6.0, 72.0, 83.3, 92.7, 91.0, 84.2, 94.7, 72.8],
  "Qwen 3.8 Max / Claude Code": [56.1, 51.8, 60.3, 105.0, 271.0, 32.0, 43.0, 86.0, 84.8, 79.0, 87.9, 77.4, 71.6],
  "Kimi K3 / Claude Code": [62.0, 58.6, 65.4, 79.5, 202.0, 23.0, 47.0, 85.1, 89.3, 93.5, 85.3, 85.5, 85.1],
  "DeepSeek V4 Pro / Claude Code": [46.0, 42.1, 50.1, 97.5, 201.0, 13.0, 24.0, 79.2, 79.0, 89.4, 68.2, 75.8, 71.4],
  "GLM 5.3 / Claude Code": [51.8, 47.7, 55.9, 94.0, 144.0, 33.0, 31.0, 87.1, 84.1, 87.5, 75.6, 82.5, 80.8],
};
const versions:Record<string,string> = {'mini-swe-agent':'2.4.6','Claude Code':'2.1.259',Codex:'0.154.0'};
function check(ok:unknown):asserts ok {
  if (!ok) throw Error('Spec2Repo data no longer match the paper edition');
}
function pct(n:number) { check(Number.isFinite(n) && n>=0 && n<=100); return n; }
const board:Leaderboard = {
  benchmark:'spec2repo',
  url:'https://openenvision.github.io/Spec2Repo/#leaderboard',
  feed,static:'paper',
  terms:'The project publishes task results and aggregate scores in the data file for its paper.',
  headline:'Functional completion rate averages each task’s share of fully delivered capabilities. The authors use 10,000 bootstrap samples of tasks for the 95% confidence interval.',
  aliases:{'Qwen 3.8 Max':'qwen3-8-max-0902','GPT 5.6 Sol':'gpt-5-6-sol'},
  harnesses:'system',reference:['mini-swe-agent 2.4.6'],
  chart:{
    title:'Spec2Repo · API cost and functional completion',
    x:{key:'medianCost',label:'Median API cost per run',unit:'$',better:'lower'},
    y:{key:'score',label:'Functional completion rate',unit:'%',better:'higher'},
    note:'Figure 9 uses list prices with prompt caching.',
  },
  stats:{
    pass:{name:'Test pass rate',unit:'%',better:'higher'},
    resolved:{name:'Tasks with all tests passing',unit:'count',better:'higher'},
    almost:{name:'Tasks missing at most one capability',unit:'count',better:'higher'},
    medianCost:{name:'Median API cost per run',unit:'usd',better:'lower'},
    medianTokens:{name:'Median input and output tokens per run',unit:'millions',better:'lower'},
    medianCalls:{name:'Median API calls per run',unit:'count',better:'lower'},
    medianSteps:{name:'Median tool-calling turns per run',unit:'count',better:'lower'},
    medianOutput:{name:'Median output tokens per run',unit:'thousands',better:'lower'},
    medianTests:{name:'Median test commands per run',unit:'count'},
    nearPass:{name:'Runs passing at least 95% of tests',unit:'count',better:'higher'},
    nearMiss:{name:'Share of those runs with unresolved tasks',unit:'%',better:'lower'},
  },
  async fetch() {
    const s=await fetchText(feed);
    const match=/^\/\*[^\n]*\*\/\s*window\.S2R\s*=\s*(\{[\s\S]*\});\s*$/.exec(s);
    check(match);
    const data=JSON.parse(match[1]) as {configs:Config[];tasks:Task[];config_labels:string[]};
    const {tasks,configs}=data;
    check(tasks.length===150 && configs.length===12 && data.config_labels.length===12);
    check(new Set(tasks.map(t=>t.name)).size===150 && tasks.reduce((a,t)=>a+t.tests,0)===16597 && tasks.reduce((a,t)=>a+t.caps,0)===1962);
    const parts:Record<string,BoardPart> = {};
    for (const [lang,name] of Object.entries(langs)) {
      parts[lang]={name,group:'Functional completion'};
      parts['pass_'+lang]={name,group:'Test pass rate'};
    }
    for (const t of tasks) {
      check(/^[a-z0-9_-]+$/.test(t.name) && Object.hasOwn(langs,t.lang) && t.fcr.length===12);
      check(t.resolved===t.fcr.filter(v=>v===100).length && Number.isSafeInteger(t.caps) && t.caps>0);
      parts['task_'+t.name]={name:t.name,group:langs[t.lang]+' tasks'};
    }
    const rows:LeaderboardRow[]=[];
    const seen=new Set<string>();
    for (const [i,c] of configs.entries()) {
      const key=c.model+' / '+c.scaffold;
      const label=c.scaffold==='mini-swe-agent'?'mini':c.scaffold==='Codex'?'Codex':'CC';
      check(data.config_labels[i]===c.model+' · '+label && c.group===(label==='mini'?'mini':'cli'));
      check(!seen.has(key) && Object.hasOwn(appendix,key) && Object.hasOwn(versions,c.scaffold));
      seen.add(key);
      if (c.model==='Qwen 3.8 Max') check(c.key==='qwen3.8-max-0902');
      const [score,low,high,medianSteps,medianOutput,medianTests,nearPass,nearMiss,...langPass]=appendix[key];
      check(score===c.fcr && low<=score && score<=high && Object.keys(c.lang).length===5);
      check([c.cost,c.tokens,c.calls].every(v=>Number.isFinite(v) && v>0));
      const metrics:Record<string,number>={pass:pct(c.pass),resolved:c.resolved,almost:c.almost,
        medianCost:c.cost,medianTokens:c.tokens,medianCalls:c.calls,medianSteps,medianOutput,medianTests,nearPass,nearMiss};
      for(const [j,lang] of Object.keys(langs).entries()) {
        metrics[lang]=pct(c.lang[lang]); metrics['pass_'+lang]=langPass[j];
      }
      for (const t of tasks) metrics['task_'+t.name]=pct(t.fcr[i]);
      check(tasks.filter(t=>t.fcr[i]===100).length===c.resolved);
      check(tasks.filter(t=>Math.round(t.caps*(100-t.fcr[i])/100)<=1).length===c.almost);
      check(Math.abs(tasks.reduce((a,t)=>a+t.fcr[i],0)/150-score)<0.06);
      const setting=c.model==='Claude Opus 5'?'High effort, adaptive thinking':'High effort';
      rows.push({model:c.model,score,low,high,setting,harness:c.scaffold+' '+versions[c.scaffold],metrics});
    }
    board.parts=parts;
    return rows;
  },
};
export default board;
