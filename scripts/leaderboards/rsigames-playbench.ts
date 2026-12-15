import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';
const feed='https://arxiv.org/html/2612.17023';
function check(ok:unknown):asserts ok{if(!ok)throw Error('RSIGames-PlayBench three-stage results changed');}
function read(s:string){check(/^[+-]?\d+(?:\.\d+)?$/.test(s));return Number(s);}
function close(x:number,y:number){check(Math.abs(x-y)<0.016);}
function harmonic(a:number[]){check(a.every(x=>x>0));return 3/a.reduce((v,x)=>v+1/x,0);}
function interval(s:string,estimate:number){
  const b=s.match(/^\[([+-]?\d+\.\d+),\s*([+-]?\d+\.\d+)\]$/);check(b);
  const v=b.slice(1).map(read);check(v[0]<=estimate && v[1]>=estimate);return v;
}
const csv=['minimax-m4','qwen4-max','gemini-4-carbon','step-5','glm-5.4','deepseek-flash','kimi-k3.1-pro','gpt-6.2-astra','claude-opus-5-5'];
const executor='Gemini 4 Hydrogen';
export default {
  benchmark:'rsigames-playbench',feed,url:feed+'#S7.T9',terms:PAPER_TERMS,static:'paper',
  headline:'Frozen H is the harmonic mean of three stage means, each over three starts. A learner writes the rules and Gemini 4 Hydrogen plays. Baselines use the learner as player.',
  parts:{
    frozen11:{name:'World 1-1',unit:'score'},frozen21:{name:'World 2-1',unit:'score'},frozen14:{name:'World 1-4',unit:'score'},
  },
  stats:{
    base11:{name:'Baseline, World 1-1',unit:'score'},base21:{name:'Baseline, World 2-1',unit:'score'},base14:{name:'Baseline, World 1-4',unit:'score'},
    displayBase:{name:'Baseline display score',unit:'score'},displayFrozen:{name:'Frozen display score',unit:'score'},
    displayChange:{name:'Change on the display scale',unit:'score'},
    baseline:{name:'Baseline H, learner plays',unit:'score',better:'higher'},
    rank:{name:'Frozen rank',unit:'count',better:'lower',note:'90% conditional interval for fixed rules.'},
    wins:{name:'Starts with higher score out of nine',unit:'count'},
    difference:{name:'Frozen H minus baseline H',unit:'score',note:'90% conditional interval. The player and rules both change.'},
    relative:{name:'Change relative to the baseline',unit:'%'},
    p:{name:'Paired Wilcoxon p-value',unit:'score'},holm:{name:'Holm-adjusted p-value',unit:'score'},
    executor:{name:'Gemini 4 Hydrogen without rules, H',unit:'score',note:'The authors ran this control after the original evaluation.'},
    swap:{name:'Executor without rules minus baseline H',unit:'score'},
    rule:{name:'Frozen H minus executor without rules',unit:'score',note:'95% bootstrap interval. The executor-only run was a later control.'},
  },
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('mario-v3-2026-12-05')&&html.includes('dc7ac3cc35287b686eed467d77c6e958043ed73c'));
    const get=(key:string)=>{
      const p=html.split('id="'+key+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(x=>x.text));
    };
    const roles=get('S3.T3'),a=get('S7.T9'),s=get('A2.T2'),lab=get('A8.T12'),ctl=get('S10.T15');
    check(roles.length===4 && roles[3][2]===executor && roles[3][1]==='3 / stage' && roles[1][2]==='the learner model itself');
    check(a.length===11 && s.length===12 && lab.length===11 && ctl.length===12);
    check(a[0].slice(0,4).join('|')==='Learner|Rank|Base H H|Frozen H H' && a[0][5].startsWith('90% CI') && a[0][7]==='Pairs up');
    check(s[0].join('|')==='|Baseline stage mean|Frozen stage mean|Display score' && s[1].slice(1,9).join('|')==='1-1|2-1|1-4|1-1|2-1|1-4|Base|Frozen');
    check(lab[0][1]==='Three-stage CSV label' && lab[10][1]==='gemini-4-hydrogen' && ctl[0][7].startsWith('95% CI'));
    const rows:LeaderboardRow[]=[];
    for(const [i,r]of a.slice(1,10).entries()){
      const model=r[0],stage=s[i+2],c=ctl[i+1],id=lab[i+1];
      check(r.length===10 && stage.length===10 && c.length===8 && model===stage[0] && c[0]===model && id[0]===model && id[1]===csv[i]);
      const [rank,baseline,score,difference]=r.slice(1,5).map(read),v=stage.slice(1).map(read);
      check(rank===i+1 && c[1]===r[2] && c[3]===r[3] && c[2]==='12.95' && r[6].endsWith('%') && /^\d\/9$/.test(r[7]));
      close(harmonic(v.slice(0,3)),baseline);close(harmonic(v.slice(3,6)),score);close(v[7]-v[6],v[8]);close(score-baseline,difference);
      const [base11,base21,base14,frozen11,frozen21,frozen14,displayBase,displayFrozen,displayChange]=v;
      const [rankLow,rankHigh]=r[9].split('–').map(read),[p,holm]=r[8].replace(/ ∗$/,'').split(' / ').map(read);
      check(rankLow<=rank && rank<=rankHigh && p>=0 && p<=holm && holm<=1);
      const [differenceLow,differenceHigh]=interval(r[5],difference);
      // LaTeXML emits both rendered math and its annotation. Read only the rendered expression.
      const signed=(str:string)=>read(str.split('{')[0].replaceAll(' ','').replace('−','-'));
      const swap=signed(c[5]),rule=signed(c[6]),ctlScore=read(c[2]);
      check(signed(c[4])===difference);close(swap+rule,difference);close(ctlScore+rule,score);
      const [ruleLow,ruleHigh]=interval(c[7].split(']')[0].replaceAll(' ','').replaceAll('−','-')+']',rule);
      const relative=read(r[6].slice(0,-1)),wins=read(r[7][0]);
      check(Math.abs(relative-100*difference/baseline)<0.8);
      rows.push({model,models:[model,executor],setting:'Frozen rules · Gemini 4 Hydrogen plays',trials:3,score,
        metrics:{base11,base21,base14,frozen11,frozen21,frozen14,displayBase,displayFrozen,displayChange,baseline,difference,
          relative,wins,rank,p,holm,differenceLow,differenceHigh,rankLow,rankHigh,executor:ctlScore,swap,rule,ruleLow,ruleHigh}});
    }
    check(new Set(rows.map(r=>r.model)).size===9 && rows.every((r,i)=>!i||r.score<rows[i-1].score));
    check(rows.reduce((s,r)=>s+r.metrics!.wins,0)===63 && a[10][7]==='63/81');
    close(rows.reduce((s,r)=>s+r.score,0)/9,read(a[10][3]));
    return rows;
  },
} satisfies Leaderboard;
