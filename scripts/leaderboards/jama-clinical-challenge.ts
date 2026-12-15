// JAMA Clinical Challenge tests medical multiple-choice answering and explanation.
// This importer reads Table 2 of the benchmark paper and uses zero-shot answer accuracy.
import type {Leaderboard, LeaderboardRow} from './types.ts';
import {paperHtml,PAPER_TERMS} from '../lib/boards/arxiv-throttled.ts';
import {paperTables,grid,checked} from '../lib/boards/arxiv-span-tables.ts';
const URL='https://arxiv.org/html/2402.18060';
// Section 3.1 explicitly identifies GPT-3.5 (gpt-3.5-turbo-0613), GPT-4 (gpt-4-0613), Llama 2 (Llama-2-70b-chat), and Llama 3 (Llama-3-70b-chat).
const mapName:Record<string,string>={'GPT-3.5':'gpt-3.5-turbo-0613','GPT-4':'gpt-4-0613','Llama 2':'Llama-2-70b-chat-hf','Llama 3':'Llama-3-70B-Instruct'};
const board:Leaderboard={benchmark:'jama-clinical-challenge',static:'paper',url:URL,feed:URL,terms:PAPER_TERMS,aliases:{'Llama-3-70B-Instruct':'llama-3-70b'},async fetch(){
 const table=paperTables(await paperHtml(URL)).map(grid).find(t=>t[0]?.[0]==='Prompting');
 if(!table) throw new Error('JAMA prediction table missing');
 const names=table[1]?.slice(2); const row=table.find(r=>r[1]==='JAMA'&&r[0]!=='X→RY');
 if(!names||!row||names.length<7) throw new Error('JAMA table columns changed');
 return checked(names.map((model,i)=>({model:mapName[model]??model,setting:'zero-shot X→Y',score:Number(row[i+2])})),7);
}};
export default board;
