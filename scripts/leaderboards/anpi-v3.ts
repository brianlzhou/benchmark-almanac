import type { Leaderboard, LeaderboardRow, BoardStat, BoardPart } from './types.ts';
import { fetchText } from '../lib/util.ts';

const page='https://pretraining-index.github.io/v3.html';
const domains=['code','essays','news','papers','reference'];
type Scale={est:number;pub:number|null;interval:[number,number];extrap:boolean;interval_kind:string};
type Result={
  name:string;model_id:string;provider:string;lab:string;access:string;
  n_ok:number;n_total:number;n_scored_blanks:number;n_hard_ok:number;n_missing_v2:number;
  acc_ci:number;domains:Record<string,number>;code_acc:number;prose_acc:number;
  code_acc_v2:number;code_acc_hard:number;v1_top1:number;v1_auc:number;
  x_dual:number;x_dual_t1:number;x_code:number;
  floor:boolean;template_bypass:boolean;asl3_blocked:boolean;
  code_scales:Record<string,Scale>;
};
type Published={
  meta:{version:string;n_models:number;n_labs:number;n_docs:number;n_complete:number;n_hard_complete:number;
    n_hard_accepted:number;total_blanks_per_model:number;honest:{sigma_x:number;live_mix:string}};
  models:Result[];
};
function check(test:unknown):asserts test {
  if (!test) throw Error('ANPI v3 edition, completeness or calibration changed');
}
function pct(x:number) {
  check(Number.isFinite(x) && x>=0 && x<=100);return x;
}
function validCount(x:number,max:number) {
  check(Number.isSafeInteger(x) && x>0 && x<=max);return x;
}
const parts:Record<string,BoardPart> = {
  cloze:{name:'Fill in the blanks',unit:'%',group:'Direct answers'},
  continuation:{name:'Choose the correct continuation',unit:'%',group:'Direct answers'},
  prose:{name:'Prose',unit:'%',group:'Cloze'},
  codeV2:{name:'Original code bank',unit:'%',group:'Code'},
  codeHard:{name:'Code-Hard',unit:'%',group:'Code'},
};
for(const k of domains)parts[k]={name:k[0].toUpperCase()+k.slice(1),unit:'%',group:'Cloze by domain'};
const stats:Record<string,BoardStat> = {
  frontierCode:{name:'Frontier Code index',unit:'index',better:'higher'},
  auc:{name:'Continuation AUC',unit:'score',better:'higher'},
  documents:{name:'Cloze documents completed out of 582',unit:'count',better:'higher'},
  hardDocuments:{name:'Code-Hard excerpts completed out of 82',unit:'count',better:'higher'},
  blanks:{name:'Scored blanks out of 5,514',unit:'count',better:'higher'},
};
for(const [id,name] of [['openai','OpenAI'],['anthropic','Anthropic']]) {
  stats[id+'Estimate']={name:name+' code loss estimate',unit:'score',better:'lower',note:'The two publishers use different loss scales. The intervals reflect calibration error.'};
  stats[id+'Published']={name:name+' published code loss',unit:'score',better:'lower'};
}
export default {
  benchmark:'anpi-v3',url:page,feed:page,
  terms:'Anpaure publishes these aggregate results and calibration formulas on the public v3 leaderboard.',
  headline:'General ANPI combines five-domain cloze accuracy and continuation choice. Scores anchor GPT-4o at 100 and Claude Opus 4.5 at 125. Approximate 95% intervals use cross-lab calibration.',
  aliases:{'Nemotron 3 Nano Base':'nemotron-3-nano-30b-a3b-base','Nemotron 3 Super Base':'nemotron-3-super-120b-a12b-base'},
  parts,stats,
  async fetch():Promise<LeaderboardRow[]> {
    const html=await fetchText(page, { redirect: 'error' });
    const blocks=[...html.matchAll(/^const DATA = (\{[^\r\n]+\});\s*$/gm)];
    check(blocks.length===1 && html.includes('100 + 25 * (x - a0) / (a1 - a0)') &&
      html.includes('1.96 * H.sigma_x * 25 / (ga1 - ga0)') &&
      html.includes('m.name === "GPT-4o").x_dual') && html.includes('m.name === "Claude Opus 4.5").x_dual'));
    const {meta,models}=JSON.parse(blocks[0][1]) as Published;
    check(meta.version==='ANPI v3' && meta.honest.live_mix==='Dual-T1' && meta.n_docs===582 && meta.total_blanks_per_model===5514);
    check(models.length===meta.n_models && models.length>=108 && new Set(models.map(m=>m.name)).size===models.length);
    check(new Set(models.map(m=>m.model_id)).size===models.length && new Set(models.map(m=>m.lab)).size===meta.n_labs);
    check(models.filter(m=>m.n_ok===582).length===meta.n_complete && models.filter(m=>m.n_hard_ok===82).length===meta.n_hard_complete);
    check(models.reduce((a,m)=>a+m.n_hard_ok,0)===meta.n_hard_accepted);
    const a=models.find(m=>m.name==='GPT-4o'),b=models.find(m=>m.name==='Claude Opus 4.5');
    check(a && b && a.x_dual>b.x_dual && a.x_code>b.x_code);
    // Use the site's fmtAnpi scale and its interval around the rounded score.
    const index=(m:Result,k:'x_dual'|'x_code')=>{
      check(Number.isFinite(m[k]));
      return Number((100+25*(m[k]-a[k])/(b[k]-a[k])).toFixed(1));
    };
    const half=Math.abs(1.96*meta.honest.sigma_x*25/(b.x_dual-a.x_dual));
    check(Number.isFinite(half) && half>0);
    return models.map(m=>{
      check(m.name && m.model_id && m.provider && ['open','closed'].includes(m.access));
      check(typeof m.template_bypass==='boolean' && typeof m.floor==='boolean' && Number.isSafeInteger(m.n_missing_v2) && m.n_missing_v2>=0);
      if(m.name==='Nemotron 3 Nano Base') check(m.model_id==='nvidia/nemotron-3-nano-30b-a3b');
      if(m.name==='Nemotron 3 Super Base') check(m.model_id==='nvidia/nemotron-3-super-120b-a12b');
      check(m.x_dual===m.x_dual_t1 && m.n_total===582 && m.n_ok===500-m.n_missing_v2+m.n_hard_ok);
      const score=index(m,'x_dual');
      const metrics:Record<string,number>={
        frontierCode:index(m,'x_code'),documents:validCount(m.n_ok,582),hardDocuments:validCount(m.n_hard_ok,82),
        blanks:validCount(m.n_scored_blanks,5514),continuation:pct(m.v1_top1),cloze:pct(m.acc_ci),
        codeV2:pct(m.code_acc_v2),codeHard:pct(m.code_acc_hard),prose:pct(m.prose_acc),auc:m.v1_auc,
      };
      check(Number.isFinite(m.v1_auc) && m.v1_auc>=0 && m.v1_auc<=1 && Object.keys(m.domains).length===5);
      for(const k of domains) metrics[k]=pct(m.domains[k]);
      check(Math.abs(domains.reduce((s,k)=>s+metrics[k],0)/5-m.acc_ci)<0.011 && m.code_acc===metrics.code);
      check(Math.abs((694*m.code_acc_v2+820*m.code_acc_hard)/1514-m.code_acc)<0.011);
      for(const id of ['openai','anthropic']){
        const s=m.code_scales[id];
        check(s && s.interval.length===2 && s.interval.every(Number.isFinite) && Number.isFinite(s.est));
        check(s.interval[0]<=s.est && s.est<=s.interval[1]);
        metrics[id+'Estimate']=s.est;
        metrics[id+'EstimateLow']=s.interval[0];
        metrics[id+'EstimateHigh']=s.interval[1];
        if(s.pub!==null){check(Number.isFinite(s.pub));metrics[id+'Published']=s.pub;}
      }
      const labels=[m.provider];
      if(m.n_ok!==582) labels.push(m.n_ok+'/582 cloze documents');
      if(m.floor) labels.push('floor estimate');
      if(m.template_bypass) labels.push('without chat template');
      return {model:m.name,score,open:m.access==='open',setting:labels.join(' · '),metrics,
        low:Number((score-half).toFixed(1)),high:Number((score+half).toFixed(1))};
    });
  },
} satisfies Leaderboard;
