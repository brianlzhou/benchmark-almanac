// The Open TTS Leaderboard reports average transcription error over the selected datasets and languages.
// Its public Gradio table serves historical results with and without voice cloning.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://hf-audio-open-tts-leaderboard.hf.space/gradio_api/call/_refresh_leaderboard';
const languages = ["🇬🇧 English", "🇨🇳 Chinese", "🇫🇷 French", "🇪🇸 Spanish", "🇩🇪 German", "🇮🇹 Italian", "🇯🇵 Japanese", "🇰🇷 Korean", "🇷🇺 Russian", "🇭🇰 Cantonese", "🇵🇹 Portuguese", "🇳🇱 Dutch", "🇵🇱 Polish", "🇨🇿 Czech", "🇷🇴 Romanian", "🇬🇷 Greek", "🇫🇮 Finnish", "🇹🇷 Turkish", "🇸🇦 Arabic", "🇮🇳 Hindi", "🇮🇩 Indonesian", "🇹🇭 Thai", "🇻🇳 Vietnamese", "🇮🇷 Persian"];
const langByFlag = Object.fromEntries(languages.map(l => l.split(' ') as [string, string]));
const statKeys: Record<string, string> = {
  'Average RTFx ⬆️': 'averageRtfx',
  'Average SIM ⬆️': 'averageSim',
  'UTMOS (en) ⬆️': 'utmosEn',
  'KOMOS (ko) ⬆️': 'komosKo',
};
const datasets = ["Seed-TTS", "CV3-Eval", "MiniMax", "Neyshekar"];
export function ttsRelease(benchmark:string,version:string,langCount:number,datasetCount:number,minimum:number,includeUtmos=false):Leaderboard {
 const hasUtmos = includeUtmos || !['open-tts-leaderboard-1-0', 'open-tts-leaderboard-1-1'].includes(benchmark);
 const hasKomos = !['open-tts-leaderboard-1-0', 'open-tts-leaderboard-1-1', 'open-tts-leaderboard-1-2', 'open-tts-leaderboard-1-3'].includes(benchmark);
 const board:Leaderboard={benchmark,feed,url:'https://huggingface.co/spaces/hf-audio/open_tts_leaderboard',
   terms:'Hugging Face allows crawling. The Space and source datasets retain their respective licenses.',
   stats:{
     averageRtfx:{name:'Average real-time factor',unit:'speedup',better:'higher'},
     averageSim:{name:'Average speaker similarity',unit:'score',better:'higher'},
     ...(hasUtmos?{utmosEn:{name:'UTMOS (English)',unit:'score',better:'higher'}}:{}),
     ...(hasKomos?{komosKo:{name:'KOMOS (Korean)',unit:'score',better:'higher'}}:{}),
     languagesScored:{name:'Languages scored',unit:'count'},
   },
   async fetch(){
     const rows:LeaderboardRow[]=[];
     board.parts={};
     for(const clone of [false,true]){
       if(rows.length) await new Promise(resolve=>setTimeout(resolve,1100));
       // The callback takes every input in order. On 2026-11-23 the Space added an eighth ("Highlight models") and in
       // Dec 2026 added sample_seed (State, 0) and category ("all") while lowering the top_n slider max from 46 to 45.
       const res=await fetch(feed,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({data:[version,'',35.3,45,languages.slice(0,langCount),datasets.slice(0,datasetCount),clone,[],0,'all']}),signal:AbortSignal.timeout(60000)});
       if(!res.ok) throw new Error('TTS table callback failed: '+res.status);
       const {event_id}=await res.json();
       if(!/^[a-f\d]+$/.test(event_id)) throw new Error('Missing TTS event');
       await new Promise(resolve=>setTimeout(resolve,1100));
       const stream=await fetchText(feed+'/'+event_id);
       const raw=stream.match(/event: complete\r?\ndata: (.+)/)?.[1];
       if(!raw) throw new Error('Incomplete TTS table callback'+(/event: error/.test(stream)?' (the Space answered with an error event, so check its inputs at /gradio_api/info)':''));
       const valid=raw.replace(/"(?:\\.|[^"\\])*"|\bNaN\b/g, token=>token==='NaN'?'null':token);
       const t=JSON.parse(valid)[0].value as {headers:string[];data:(number|string|null)[][]};
       const get=(label:string)=>{const i=t.headers.indexOf(label);if(i<0) throw new Error('Missing '+label);return i;};
       const score=t.headers.indexOf('Average WER ⬇️') >= 0 ? get('Average WER ⬇️') : get('Average ER ⬇️'),model=get('Model'),size=get('Size (B)'),license=get('License'),coverage=get('Coverage');
       for(const r of t.data){
         if(typeof r[score]!=='number' || !r[model]) throw new Error('Missing TTS mean or model');
         const metrics:Record<string,number>={};
         t.headers.forEach((k,i)=>{
           const lang=k.match(/^(.+) (WER|CER)$/);
           const key=lang?`${langByFlag[lang[1]]??lang[1]} ${lang[2]}`:(statKeys[k]??k);
           if(lang) board.parts![key]=key;
           if(typeof r[i]==='number' && k!=='Rank' && ![score,size].includes(i)) metrics[key]=r[i] as number;
         });
         metrics.languagesScored=parseInt(String(r[coverage]));
         // the Space marks recently added or Pareto-frontier models with badges and trailing superscript footnote marks
         rows.push({model:text(String(r[model])).replace(/(?:\s+(?:NEW|PARETO))+(?=\s*[¹²³⁴⁵⁶⁷⁸⁹⁰]*$)/g,'').replace(/\s*[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/,'').trim(),score:r[score] as number,setting:clone?'Voice cloning':'Without voice cloning',
           link:String(r[model]).match(/href="([^"]+)"/)?.[1],params:typeof r[size]==='number'?r[size] as number:undefined,
           license:text(String(r[license]??'')),metrics});
       }
     }
     if(rows.length<minimum) throw new Error('Incomplete release tables');
     return rows;
   }
 };
 return board;
}

export default ttsRelease("open-tts-leaderboard-1-0", "08-09-2026", 9, 2, 39);
