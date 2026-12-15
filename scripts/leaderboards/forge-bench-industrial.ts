import type { Leaderboard, LeaderboardRow, BoardStat, BoardPart } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const feed='https://arxiv.org/html/2612.13637';
const csv='https://raw.githubusercontent.com/am-ns/FORGE-Bench/master/paper/tables/v5_main_results/main_results.csv';
const columns=['industrial_logic_and_fact_alignment','geometric_integrity','physical_plausibility','temporal_consistency','reference_and_motion_fidelity','application_usefulness'];
const names:Record<string,string>={
  'Wan 3.0':'Wan 3.0','Seedance 2.5':'Seedance 2.5','Kling 3.0 Standard':'Kling 3.0 Standard','Veo 3.1 Fast':'Veo 3.1 Fast',
  'HunyuanVideo-1.5':'HunyuanVideo 1.5','HunyuanVideo-1.5 Distilled':'HunyuanVideo 1.5 Distill',
  'Wan2.2-I2V-A14B':'Wan 2.2','Wan2.1-I2V-14B':'Wan 2.1','MiniMax-H3':'MiniMax H3','CogVideoX1.5-5B-I2V':'CogVideoX 1.5',
};
const axis=['il','gi','pp','tc','rm','au'],category=['Rigid-body','Topology','Fluid/thermal','Spatial','Industrial logic'];
const counts=[109,114,83,79,115],domains=['Visual security','Embodied robotics','Heavy-load construction','Precision defect','Extreme emergency'];
const targets=['Causal chain','Required event','No misleading failure','Geometry and topology','Physics','Temporal continuity','Reference fidelity','Camera motion','Application support'];
const stats:Record<string,BoardStat>={
  coverage:{name:'Required event coverage',unit:'%',better:'higher'},
  samples:{name:'Videos evaluated',unit:'count'},zero:{name:'Zero samples in the v5 results',unit:'count',better:'lower'},
};
const parts:Record<string,BoardPart>={};
for(const [i,k]of axis.entries()){
  const name=columns[i][0].toUpperCase()+columns[i].slice(1).replaceAll('_',' ');
  stats[k]={name:name+' after event gating',unit:'score',better:'higher'};
  stats['raw'+k]={name:name+' before event gating',unit:'score',better:'higher'};
}
for(const [i,n]of category.entries()){
  parts['category'+i]={name:n,group:'Task category',note:counts[i]+' tasks.'};
  stats['quality'+i]={name:n+' quality before event gating',unit:'score',better:'higher'};
  parts['domain'+i]={name:domains[i],group:'Industrial domain',note:'100 tasks.'};
  stats['events'+i]={name:domains[i]+' event coverage',unit:'%',better:'higher'};
}
for(const [i,n]of targets.entries())stats['w'+(i+1)]={name:n+' pass rate',unit:'%',better:'higher'};
function check(ok:unknown):asserts ok{if(!ok)throw Error('FORGE-Bench v5 paper or CSV changed');}
function read(s:string){check(/^\d+(?:\.\d+)?$/.test(s) && Number(s)<=100);return Number(s);}
function avg(a:number[]){return a.reduce((x,y)=>x+y,0)/a.length;}
function close(a:number,b:number,tol=0.0101){check(Math.abs(a-b)<tol);}
export default {
  benchmark:'forge-bench-industrial',url:feed+'#S3.T1',feed,terms:PAPER_TERMS+' The authors also publish the v5 aggregate CSV in their public repository.',static:'paper',
  headline:'For each of 500 videos, the judge scores six dimensions. The mean of the six scores is multiplied by event coverage. Table 1 averages those products and gives 95% intervals by scene.',
  parts,stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('FORGE-Bench') && html.includes('500 matched tasks per model') && html.includes('Rigid-body 109, Topology 114, Fluid/thermal 83, Spatial 79, Industrial logic 115'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      const t=tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
      check(t.length===14);
      return t;
    };
    const main=get('S3.T1'),cat=get('S3.T2'),dom=get('Sx1.T3'),weak=get('Sx1.T4');
    check(main[1].join('|')==='IL|GI|PP|TC|RM|AU|Cov.|Score|95% CI');
    check(cat[0].slice(1).join('|')===category.join('|') && dom[0].slice(1).join('|')===domains.join('|'));
    check(cat[1].join('|')===Array(5).fill('Qual.|Score').join('|') && dom[1].join('|')===Array(5).fill('Cov.|Score').join('|'));
    check(weak[0].join('|')==='Models|W1 Causal|W2 Event|W3 No-mislead|W4 Geom.|W5 Phys.|W6 Temp.|W7 Ref.|W8 Camera|W9 App.' && weak[13][0]==='Mean');
    for(const t of [main,cat,dom,weak]){
      const start=t===weak?1:2;
      check(t[start][0].includes('Closed-source') && t[start+5][0].includes('Open-source'));
    }
    const released=parseCsv((await fetchText(csv)).replace(/^\uFEFF/,''));
    check(released.length===10 && Object.keys(released[0]).join(',')===['model_id','model','n',...columns,'coverage','overall','ci95_low','ci95_high','zero_samples'].join(','));
    const byName=new Map(released.map(x=>[x.model,x]));
    check(Number(byName.size)===10 && new Set(released.map(x=>x.model_id)).size===10);
    const rows:LeaderboardRow[]=[];
    for(let i=3;i<main.length;i++){
      if(i===7)continue;
      const a=main[i],model=a[0].replace(/ \[ \d+ \]$/,''),label=names[model],data=byName.get(label);
      check(a.length===10 && data && data.n==='500' && data.model_id);byName.delete(label);
      const other=(tab:string[][],n:number)=>{
        const j=tab.findIndex(t=>t[0]===label);check(j>0 && (j<(tab===weak?6:7))===(i<7) && tab[j].length===n+1);
        return tab[j].slice(1).map(read);
      };
      const c=other(cat,10),d=other(dom,10),w=other(weak,9);
      const gate=a.slice(1,7).map(read),raw=columns.map(k=>read(data[k])),coverage=read(a[7]),score=read(a[8]);
      const bounds=/^\[(\d+\.\d+), (\d+\.\d+)\]$/.exec(a[9]);check(bounds);
      const low=read(bounds[1]),high=read(bounds[2]);check(low<=score && score<=high);
      for(const [k,x]of Object.entries({overall:score,coverage,ci95_low:low,ci95_high:high}))close(x,read(data[k]),0.0051);
      // The CSV axes precede event gating. The printed paper axes already include it.
      const weighted=(offset:number)=>counts.reduce((s,n,j)=>s+n*c[j*2+offset],0)/500;
      close(avg(gate),score);close(weighted(1),score);close(weighted(0),avg(raw),0.0051);
      close(avg(d.filter((_,j)=>j%2===1)),score);close(avg(d.filter((_,j)=>j%2===0)),coverage);
      check(/^\d+$/.test(data.zero_samples) && Number(data.zero_samples)<=500);
      const metrics:Record<string,number>={coverage,zero:Number(data.zero_samples),samples:Number(data.n)};
      for(const [j,k]of axis.entries()){metrics[k]=gate[j];metrics['raw'+k]=raw[j];}
      for(let j=0;j<5;j++){
        metrics['quality'+j]=c[j*2];metrics['category'+j]=c[j*2+1];
        metrics['events'+j]=d[j*2];metrics['domain'+j]=d[j*2+1];
      }
      for(const [j,value]of w.entries())metrics['w'+(j+1)]=value;
      // The existing short-name alias selects an Audio variant. The paper leaves the audio setting unspecified.
      if(model==='Veo 3.1 Fast')check(data.model_id==='veo3.1-fast');
      const display=model==='Veo 3.1 Fast'?model+' ('+data.model_id+')':model;
      rows.push({model:display,score,low,high,open:i>7,metrics});
    }
    check(byName.size===0 && rows.length===10 && weak[13].length===10);
    for(let j=1;j<=9;j++)close(avg(rows.map(r=>r.metrics!['w'+j])),read(weak[13][j]),0.0501);
    return rows;
  },
} satisfies Leaderboard;
