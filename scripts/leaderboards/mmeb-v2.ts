// MMEB v2 ranks multimodal embedding models by Overall accuracy (percent) across image, video and visual
// document tasks, with parameter counts in billions. Retain every published model, including models absent from the Almanac registry.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { text, num } from '../lib/html.ts';
const FEED='https://huggingface.co/spaces/TIGER-Lab/MMEB-Leaderboard/resolve/main/rankings/mmeb_ranking.csv';
const board:Leaderboard={benchmark:'mmeb-v2', stats: {
  agent47: { name: 'Agent (47)', unit: '%', better: 'higher', note: 'The CSV reports this column alongside V2. It includes explicit zeros and is outside the V2 headline.' },
  'Model Size(B)': { name: 'Model size', unit: 'billions' } }, parts: {
  'Image-Overall': { name: 'Image', group: 'Modality' },
  'Video-Overall': { name: 'Video', group: 'Modality' },
  'Visdoc-Overall': { name: 'Visual document', group: 'Modality' },
},url:'https://huggingface.co/spaces/TIGER-Lab/MMEB-Leaderboard',feed:FEED,terms:'Public TIGER-Lab MMEB leaderboard CSV, subject to the source repository license and Hugging Face terms.',async fetch(){
 const rows:LeaderboardRow[]=[];
 const normDate=(d:string|undefined)=>{const s=d?.trim()??'';if(/^\d{4}-\d\d-\d\d$/.test(s))return s;if(/^\d{2}-\d\d-\d\d$/.test(s))return `20${s}`;return undefined;};
 for(const r of parseCsv(await fetchText(FEED))){
  const model=text(r.Name??r.Models??'');
  const score=num(r['V2 (78)']??r.Overall);
  if(!model||score===undefined)continue;
  const metrics:Record<string,number>={};
  for(const [dst,srcs] of [['Image-Overall',['Image-Overall','Image (37)']],['Video-Overall',['Video-Overall','Video (18)']],['Visdoc-Overall',['Visdoc-Overall','Visdoc (24)']],['Model Size(B)',['Model Size(B)','Size(B)']]] as const){
   const raw=srcs.map(k=>r[k]).find(v=>v!==undefined&&v!=='');
   const n=num(raw);if(n!==undefined)metrics[dst]=n;
  }
  const agent = num(r['Agent (47)']);
  if (agent !== undefined) metrics.agent47 = agent;
  const link=r.URL&&/^https?:\/\/\S+$/.test(r.URL.trim())?r.URL.trim():undefined;
  rows.push({model,score,params:num(r['Size(B)']??r['Model Size(B)']),date:normDate(r.Date),...(link?{link}:{}),metrics});
 }
 if(!rows.length)throw new Error('No MMEB v2 scores');return rows;
}};
export default board;
