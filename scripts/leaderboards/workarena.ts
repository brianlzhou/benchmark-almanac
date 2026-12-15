// WorkArena: Table 2 WorkArena (33 tasks) is the original benchmark success rate.
// MiniWoB, WebArena, and WorkArena++ are separate tests. GPT-4o-V adds vision to the same base model.
// Category scores and standard error remain metrics.
// Rows are static paper results and will not refresh with later model releases.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';
import { paperTables as tables, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = "https://arxiv.org/html/2403.07718";
const board: Leaderboard = {
 benchmark: "workarena", static: 'paper',
 parts: {
   'Dashboard (4)': { name: 'Dashboard', group: 'Task type' },
   'Form (5)': { name: 'Form', group: 'Task type' },
   'Knowledge (1)': { name: 'Knowledge', group: 'Task type' },
   'List-filter (6)': { name: 'List filter', group: 'Task type' },
   'List-sort (6)': { name: 'List sort', group: 'Task type' },
   'Menu (2)': { name: 'Menu', group: 'Task type' },
   'Service catalog (9)': { name: 'Service catalog', group: 'Task type' },
 },
 url: "https://arxiv.org/html/2403.07718",
 feed: FEED,
 terms: "Public author results read with the Almanac user agent. Attribution and source licensing apply.",
 // Paper explicitly identifies GPT-3.5 (gpt-3.5-turbo-1106), GPT-4o (gpt-4o-2024-05-13), and Llama3 (meta-llama-3-70B-instruct).
 aliases: { 'Llama-3-70B-Instruct': 'llama-3-70b' },

 async fetch(): Promise<LeaderboardRow[]> {
const t=tables(await fetchText(FEED)).map(t=>t.map(r=>r.map(c=>c.text))).find(t=>t.some(r=>r[0]==='WorkArena (33 tasks)'));
 if(!t)throw new Error('WorkArena overall row missing');const all=t.find(r=>r[0]==='WorkArena (33 tasks)')!;
 const mapModel = (m: string) => m === 'GPT-3.5' ? 'gpt-3.5-turbo-1106' : m === 'GPT-4o' || m === 'GPT-4o-V' ? 'gpt-4o-2024-05-13' : m === 'Llama3' ? 'Llama-3-70B-Instruct' : m;
 return checked(t[0].slice(1).map((model,j)=>({model:mapModel(model),setting:model==='GPT-4o-V'?'vision and accessibility tree':'accessibility tree',harness:'BrowserGym baseline agent',score:num(all[1+j*2])!,metrics:{stderr:num(all[2+j*2])!,...Object.fromEntries(t.slice(3,10).map(r=>[r[0],num(r[1+j*2])!]))}})),4);
 },
};
export default board;
