// The attempt counts vary by task. Preserve the actual totals as statistics on each entry.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

// TillBench R1 report, Tables 4 and 6. Join supplemental columns to the same published values only.
// https://github.com/ebenworks-systems/tillbench/blob/main/report/tillbench-r1-report.pdf
const paper:Record<string,{snapshot:string;pass3:number;every:number;zu:number;sn:number;sw:number}>={
  "Imali AI": {
    "snapshot": "[99.7,99.2,100,100,99.3,100,220,100,100,100,100,100,100,96.7]",
    "zu": 100.0,
    "sn": 100.0,
    "sw": 100.0,
    "every": 119,
    "pass3": 98.0
  },
  "Claude Sonnet 5.5": {
    "snapshot": "[99.2,97.5,100,98.6,100,100,220,100,100,93.3,100,100,100,100]",
    "zu": 100.0,
    "sn": 100.0,
    "sw": 100.0,
    "every": 119,
    "pass3": 100.0
  },
  "Gemini 4 Argon": {
    "snapshot": "[95,91.1,98.3,95.7,94,100,220,100,98.1,93.3,93.3,100,100,66.7]",
    "zu": 100.0,
    "sn": 100.0,
    "sw": 100.0,
    "every": 113,
    "pass3": 92.0
  },
  "GPT-6.1 Sol": {
    "snapshot": "[95,90.8,98.3,94.2,96,100,219,96,100,100,93.3,80,100,77.8]",
    "zu": 100.0,
    "sn": 100.0,
    "sw": 100.0,
    "every": 113,
    "pass3": 96.0
  },
  "DeepSeek V4 Pro": {
    "snapshot": "[94.4,90.3,98.1,97.1,90.7,91.7,220,100,94.3,100,100,100,100,53.3]",
    "zu": 100.0,
    "sn": 83.3,
    "sw": 83.3,
    "every": 112,
    "pass3": 88.0
  },
  "Qwen 4 Max": {
    "snapshot": "[94.2,90,97.5,95.7,92,95.8,220,100,94.3,93.3,100,100,96.7,63.3]",
    "zu": 100.0,
    "sn": 83.3,
    "sw": 100.0,
    "every": 111,
    "pass3": 88.0
  },
  "Mistral Large 3": {
    "snapshot": "[72,64.1,79.8,75.7,66.7,66.7,217,69.3,77.5,73.3,66.7,96.7,100,13.3]",
    "zu": 75.0,
    "sn": 60.0,
    "sw": 55.6,
    "every": 84,
    "pass3": 63.3
  },
  "Kimi K3": {
    "snapshot": "[70.6,63.3,77.5,74.3,65.3,56.9,220,61.3,78.1,86.7,77.8,33.3,83.3,56.7]",
    "zu": 50.0,
    "sn": 44.4,
    "sw": 83.3,
    "every": 70,
    "pass3": 36.0
  }
};

const site = 'https://ebenworks-systems.github.io/tillbench/';
const systems = 'https://huggingface.co/datasets/ebenworks/tillbench/resolve/main/systems-r1.jsonl';
const familySite = 'https://imaliai.co.za/benchmark/';
const families = {record:'Record',lookup:'Look up',compare:'Compare',fix:'Fix',workflow:'Workflow',restraint:'Restraint',advise:'Advise'};
const sizes = [25,35,15,15,10,10,10];
function check(condition:unknown):asserts condition {
  if (!condition) throw Error('TillBench R1 table mismatch');
}
function readTable(html:string,header:string[]) {
  const matches=tables(html).map(t=>t.map(r=>r.map(c=>c.text))).filter(t=>t[0]?.join('|')===header.join('|'));
  check(matches.length===1 && matches[0].length>=9);
  const rows=matches[0].slice(1);
  check(rows.every(r=>r.length===header.length && r[0]) && new Set(rows.map(r=>r[0])).size===rows.length);
  return new Map(rows.map(r=>[r[0],r.slice(1)]));
}
function pct(x:string) {
  check(/^\d+\.\d%$/.test(x) && parseFloat(x)<=100);
  return parseFloat(x);
}
export default {
  benchmark:'tillbench',url:site,feed:systems,
  terms:'Ebenworks publishes the aggregate R1 scores in its public systems file and on two pages.',
  headline:'Each of 120 tasks has equal weight. Public tasks have one scheduled attempt and private tasks three. Unanswered provider requests are excluded. The intervals use 10,000 bootstrap samples.',
  harnesses:'system',
  parts:{
    public:{name:'Public',group:'Access'},private:{name:'Private',group:'Access'},
    translated:{name:'Translated',group:'Language'},
    zu:{name:'isiZulu',group:'Language'},sw:{name:'Kiswahili',group:'Language'},
    sn:{name:'chiShona',group:'Language',note:'Five tasks for Mistral Large 3 and six for the other systems in the R1 report.'},
    ...Object.fromEntries(Object.entries(families).map(([k,name])=>[k,{name,group:'Task family'}])),
  },
  stats:{
    pass3:{name:'Private tasks passed on all three trials',unit:'%',better:'higher',note:'Only tasks with three counted attempts qualify. Mistral Large 3 had 49, all others 50.'},
    every:{name:'Tasks passed on every trial',unit:'count',better:'higher'},
    attempts:{name:'Attempts counted out of 220',unit:'count'},missing:{name:'Unanswered attempts',unit:'count',better:'lower'}},
  async fetch() {
    const html=await fetchText(site), detail=await fetchText(familySite);
    check(html.includes('11 December 2026') && html.includes('120 tasks') && detail.includes('TillBench'));
    const scores=readTable(html,['System','Tasks passed','95% interval','Public','Private','Translated','Attempts counted']);
    const byType=readTable(detail,['System',...Object.values(families).map((n,i)=>n+' '+sizes[i]+' tasks')]);
    const checkScores=readTable(detail,['System','Tasks passed','95% interval','Translated tasks','Attempts counted']);
    check(byType.size===scores.size && checkScores.size===scores.size);
    const precision=new Map<string, {pass_pct:number;ci95:number[];public_pct:number;private_pct:number;translated_pct:number;
      attempts_counted:number;attempts_missing:number;by_family:Record<string,number>;kind:string}>();
    for(const line of (await fetchText(systems)).trim().split(/\r?\n/)) {
      const system=JSON.parse(line);
      check(system.name && !precision.has(system.name) && system.key && Number.isInteger(system.rank));
      precision.set(system.name,system);
    }
    check(precision.size===scores.size);
    const rows:LeaderboardRow[]=[];
    for(const [model,r]of scores) {
      const [overall,interval,pub,priv,translated,attempts]=r;
      const ci=/^(\d+\.\d) to (\d+\.\d)$/.exec(interval);
      const count=/^(\d+) of 220$/.exec(attempts);
      const parts=byType.get(model);
      check(ci && count && parts && checkScores.get(model)?.join('|')===[overall,interval,translated,attempts].join('|'));
      const low=Number(ci[1]),high=Number(ci[2]),score=pct(overall);
      check(low<=score && score<=high && high<=100 && Number(count[1])>0 && Number(count[1])<=220);
      const exact=precision.get(model);
      check(exact && exact.pass_pct===score && exact.ci95.length===2 && exact.ci95[0]===low && exact.ci95[1]===high);
      check(exact.public_pct===pct(pub) && exact.private_pct===pct(priv) && exact.translated_pct===pct(translated));
      check(exact.attempts_counted===Number(count[1]) && exact.attempts_missing===220-exact.attempts_counted);
      check(exact.kind===(model==='Imali AI'?'product':"model on TillBench's open tools"));
      check(Object.keys(exact.by_family).length===sizes.length);
      const metrics:Record<string,number>={public:pct(pub),private:pct(priv),translated:pct(translated),attempts:exact.attempts_counted,missing:exact.attempts_missing};
      check(Math.abs((70*metrics.public+50*metrics.private)/120-score)<=0.101);
      let sum=0;
      for(const [i,key]of Object.keys(families).entries()){
        check(/^\d+$/.test(parts[i]) && Number(parts[i])<=100);
        const fraction=exact.by_family[key];
        check(Number.isFinite(fraction) && fraction>=0 && fraction<=100 && Math.abs(fraction-Number(parts[i]))<=0.5);
        metrics[key]=fraction;
        sum+=metrics[key]*sizes[i];
      }
      // A missing public attempt can change a family denominator. It is never a failed attempt.
      check(Math.abs(sum/120-score)<=0.101+100*exact.attempts_missing/120);
      const extra=paper[model];
      if(extra && extra.snapshot===JSON.stringify([score,low,high,metrics.public,metrics.private,metrics.translated,metrics.attempts,...Object.keys(families).map(k=>metrics[k])])) {
        const {zu,sn,sw,pass3,every}=extra;
        Object.assign(metrics,{zu,sn,sw,pass3,every});
      }
      rows.push({model,score,low,high,metrics,setting:'R1',date:'2026-12-11',submitter:'Ebenworks',
        ...(model==='Imali AI'?{harness:'Imali AI',agentOrg:'Ebenworks'}:{})});
    }
    return rows;
  },
} satisfies Leaderboard;
