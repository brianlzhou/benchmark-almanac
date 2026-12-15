// BTF-3's pooled Brier/RPS score covers all 2,386 questions, with numeric questions weighted threefold.
// The page's current bundle contains JSON data, decoded without executing downloaded JavaScript.
// Cost is the published mean agent LLM spend per forecast on the August cohort, not the full score cohort.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
const PAGE='https://evals.futuresearch.ai/';
const unquote=(s:string)=>s.replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g,(_,e:string)=>e.length>1?String.fromCharCode(parseInt(e.slice(1),16)):({n:'\n',t:'\t',r:'\r',b:'\b',f:'\f',v:'\v',0:'\0'} as Record<string,string>)[e]??e);
const board:Leaderboard={benchmark:'btf-3',url:PAGE+'#btf3',feed:PAGE+' (current app/page bundle: pooled scores and forecast costs)',
parts: {
  binaryBrier: { name: 'Binary', group: 'Task type' },
  numericRps: { name: 'Numeric', group: 'Task type' },
},
 stats: {
  binaryLo: { name: 'Binary Brier 95% CI lower bound', unit: 'score' },
  binaryHi: { name: 'Binary Brier 95% CI upper bound', unit: 'score' },
  numericLo: { name: 'Numeric RPS 95% CI lower bound', unit: 'score' },
  numericHi: { name: 'Numeric RPS 95% CI upper bound', unit: 'score' },
  nBinary: { name: 'Binary questions', unit: 'count' },
  nNumeric: { name: 'Numeric questions', unit: 'count' },
  binaryPerForecast: { name: 'August 2026 binary cost per forecast', unit: 'usd' },
  numericPerForecast: { name: 'August 2026 numeric cost per forecast', unit: 'usd' },
 },
 terms:'FutureSearch terms restrict automated extraction; Benchmark Almanac credits FutureSearch and links the source.',
 chart:{title:'Pooled score vs. forecast cost',note:'Score uses the full cohort. Cost is mean agent LLM spend per forecast on the August 2026 cohort.',x:{key:'cost',label:'Cost per forecast',unit:'$',better:'lower'},y:{key:'score',label:'Pooled score',better:'lower'}},
 async fetch():Promise<LeaderboardRow[]> {
  const html=await fetchText(PAGE);const src=html.match(/src="([^\"]*\/app\/page-[^\"]+\.js)"/)?.[1];if(!src)throw new Error('FutureSearch page bundle missing');
  const js=await fetchText(new URL(src,PAGE).href);const blobs=[...js.matchAll(/JSON\.parse\('((?:[^'\\]|\\.)*)'\)/g)].map(m=>JSON.parse(unquote(m[1])));
  const arrays=blobs.flatMap(d=>Object.values(d).filter(Array.isArray)) as any[][];
  const scores=arrays.find(a=>a[0]?.pooled!==undefined),costs=arrays.find(a=>a[0]?.pooledPerForecast!==undefined);
  if(!scores||!costs)throw new Error('BTF-3 score/cost data missing');
  const visible=tables(html).find(t=>t[0][0]?.text==='Agent' && t[0][1]?.text.startsWith('Pooled score'));
  if(!visible || !js.includes('Brackets are 95% confidence intervals') || !js.includes('August 2026')) throw new Error('Missing BTF-3 table metadata');
  return scores.map(r=>{const c=costs.find(c=>c.label===r.label);const m=r.label.match(/^(.*?)\s+\(([^)]+)\)$/);
   const line=visible.slice(1).find(row=>row[0].text.replace(/^\d+\s+/, '').replace(/\s*[*§]+$/, '')===r.label);
   if(!line) throw new Error('Missing BTF-3 agent');
   // Retain the full bundle bounds after verifying the corresponding visible intervals.
   const bounds=(i:number, lo:number, hi:number) => {
    const match=/\[\s*(\d+\.\d+)\s*–\s*(\d+\.\d+)\s*\]/.exec(line[i].text);
    if(!match || match[1]!==lo.toFixed(3) || match[2]!==hi.toFixed(3)) throw new Error('BTF-3 bounds mismatch');
    return [lo,hi];
   };
   const [binaryLo,binaryHi]=bounds(2,r.binaryLo,r.binaryHi);
   const [numericLo,numericHi]=bounds(3,r.numericLo,r.numericHi);
   return {
   model:m?.[1]??r.label,setting:m?.[2],score:r.pooled,cost:c?.pooledPerForecast,
   metrics:{ciLow:r.pooledLo,ciHigh:r.pooledHi,binaryBrier:r.binaryBrier,numericRps:r.numericRps,
    binaryLo,binaryHi,numericLo,numericHi,nBinary:r.nBinary,nNumeric:r.nNumeric,
    ...(c?{binaryPerForecast:c.binaryPerForecast,numericPerForecast:c.numericPerForecast}:{})},
  };});
 }};
export default board;
