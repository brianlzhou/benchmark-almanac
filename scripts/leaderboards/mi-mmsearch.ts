import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';
const feed='https://arxiv.org/html/2612.17347';
const stats:Record<string,BoardStat>={};
for(const [num,k]of [[2,'two'],[3,'three']] as const){
  for(let i=1;i<=num;i++)stats[k+'No'+i]={name:num+' images, image '+i+' removed',unit:'%',better:'higher'};
  stats[k+'None']={name:num+' images, all removed',unit:'%',better:'higher'};
}
function check(ok:unknown):asserts ok{if(!ok)throw Error('MI-MMSearch paper changed');}
function read(s:string){check(/^\d+(?:\.\d+)?$/.test(s) && Number(s)<=100);return Number(s);}
export default {
  benchmark:'mi-mmsearch',url:feed+'#S3.T2',feed,terms:PAPER_TERMS,static:'paper',
  headline:'Accuracy over 339 questions, with GPT-4o judging the answers. Direct inference uses no tools. Agent inference permits up to 50 tool-use iterations.',
  parts:{one:{name:'One image',unit:'%',note:'98 questions.'},two:{name:'Two images',unit:'%',note:'144 questions.'},three:{name:'Three images',unit:'%',note:'97 questions.'}},stats,
  async fetch(){
    const html=await paperHtml(feed);
    check(html.includes('MI-MMSearch') && html.includes('gpt-4o') && html.includes('Claude Sonnet 4.6'));
    const get=(id:string)=>{
      const p=html.split('id="'+id+'"');check(p.length===2);
      return tables(p[1].split('</figure>')[0])[0].map(r=>r.map(c=>c.text));
    };
    const t=get('S3.T2'),a=get('S3.T3'),meta=get('A2.T1');
    check(t.length===29 && t[0].join('|')==='Models|Overall|Num Images 1 (98)|Num Images 2 (144)|Num Images 3 (97)');
    check(t[1][0]==='Direct Inference' && t[13][0]==='Agent Inference');
    const ns=[339,98,144,97];
    check(meta[3].join('|')==='Unique questions|339' && [6,7,8].every((r,i)=>meta[r][1].startsWith(ns[i+1]+' ')));
    const rows:LeaderboardRow[]=[],seen=new Set<string>();
    for(let i=2;i<t.length;i++){
      if(i===13)continue;
      const [name,...raw]=t[i],setting=i<13?t[1][0]:t[13][0];
      check(name && raw.length===4 && !seen.has(setting+name));seen.add(setting+name);
      if(i>=14 && i<=24)check(t[i-12][0]===name);
      const v=raw.map(read),[score,one,two,three]=v;
      const counts=v.map((x,j)=>Math.round(x*ns[j]/100));
      check(counts[0]===counts[1]+counts[2]+counts[3] && v.every((x,j)=>Math.abs(x-counts[j]*100/ns[j])<0.0101));
      check(Math.abs(score-(one*98+two*144+three*97)/339)<0.0101);
      rows.push({model:['gpt-4o','Gemini-2.5-Flash','Gemini-2.5-Pro'].includes(name)?name+' (snapshot unspecified)':name,setting,score,metrics:{one,two,three}});
    }
    const m=rows.find(r=>r.model==='Claude-4.6-Sonnet' && r.setting==='Agent Inference')?.metrics;
    check(m && a.length===12 && a[1][0].startsWith('3-image questions') && a[7][0].startsWith('2-image questions'));
    for(const [k,base,last]of [['three',2,6],['two',8,11]] as const){
      check(read(a[base][1])===m[k]);
      for(let j=base+1;j<=last;j++){
        const [pattern,value,delta]=a[j],x=read(value);
        const positions=pattern.split('q(').at(-1)?.split(',').map(s=>s.startsWith('\\varnothing'));
        check(positions?.length===last-base-1 && positions.every((blank,i)=>blank===(j===last||i===j-base-1)));
        check(Math.abs(x-m[k]-Number(delta.split(' ').at(-1)))<0.0001);
        m[j===last?k+'None':k+'No'+(j-base)]=x;
      }
    }
    return rows;
  },
} satisfies Leaderboard;
