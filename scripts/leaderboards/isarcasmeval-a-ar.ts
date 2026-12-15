// Organizer ranks identify the systems in the ACL paper. Its tables round some scores.
// https://aclanthology.org/2022.semeval-1.111.pdf SemEval 2022 Table 7 p. 7 and official results, Subtask A (Arabic), table 2.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const runs = [{"model":"CS-UM6P · Arabic A","submitter":"CS-UM6P"},{"model":"AlexU-AL · Arabic A","submitter":"AlexU-AL"},{"model":"rematchka · Arabic A","submitter":"rematchka"},{"model":"HIGH-TECH Team · Arabic A","submitter":"HIGH-TECH Team"},{"model":"Naive · Arabic A","submitter":"Naive"},{"model":"akaBERT · Arabic A","submitter":"akaBERT"},{"model":"SarcasmDet · Arabic A","submitter":"SarcasmDet"},{"model":"Alexa · Arabic A","submitter":"Alexa"},{"model":"X-PuDu · Arabic A","submitter":"X-PuDu"},{"model":"Plumeria · Arabic A","submitter":"Plumeria"},{"model":"niksss · Arabic A","submitter":"niksss"},{"model":"MaChAmp · Arabic A","submitter":"MaChAmp"},{"model":"underfined · Arabic A","submitter":"underfined"},{"model":"BFCAI · Arabic A","submitter":"BFCAI"},{"model":"AM · Arabic A","submitter":"AM"},{"model":"cnxup · Arabic A","submitter":"cnxup"},{"model":"stce · Arabic A","submitter":"stce"},{"model":"NULL · Arabic A","submitter":"NULL"},{"model":"Dartmouth · Arabic A","submitter":"Dartmouth"},{"model":"Amrita-CEN · Arabic A","submitter":"Amrita-CEN"},{"model":"YNU-HPCC · Arabic A","submitter":"YNU-HPCC"},{"model":"UMUTeam · Arabic A","submitter":"UMUTeam"},{"model":"connotation_clashers · Arabic A","submitter":"connotation_clashers"},{"model":"LEV · Arabic A","submitter":"LEV"},{"model":"NARD@KGP · Arabic A","submitter":"NARD@KGP"},{"model":"JCT · Arabic A","submitter":"JCT"},{"model":"MACHON · Arabic A","submitter":"MACHON"},{"model":"iaf7 · Arabic A","submitter":"iaf7"},{"model":"TechSSN · Arabic A","submitter":"TechSSN"},{"model":"Sarcastic weeps · Arabic A","submitter":"Sarcastic weeps"},{"model":"MarSan_AI · Arabic A","submitter":"MarSan_AI"},{"model":"UoR-NCL · Arabic A","submitter":"UoR-NCL"}];
const metrics: string[] = [];
const board: Leaderboard = {
 ...{"url":"https://sites.google.com/view/semeval2022-isarcasmeval/results","feed":"https://sites.google.com/view/semeval2022-isarcasmeval/results","headline":"The official Arabic ranking uses sarcastic-class F1 on a 0–1 scale. Each entry represents the team’s submitted system.","terms":"The organizers publish the 2022 results on Google Sites. Abu Farha et al. identify the teams in the ACL paper (CC BY 4.0).","benchmark":"isarcasmeval-a-ar"},
 async fetch() {
  const page = await fetchText(board.feed);
  const sections = Array.from(page.matchAll(/data-code="([^"]+)"/g), match => text(match[1]));
  if (sections.length !== 5) throw new Error('Expected the five SemEval rankings');
  const found = tables(sections[1]);
  if (found.length !== 1) throw new Error('Expected one standings table');
  const table = found[0].map(row => row.map(cell => cell.text));
  // Do not reassign teams if the organizers change ranks, participants or scores.
  if (createHash('sha256').update(JSON.stringify(table)).digest('hex') !== '57125610bfcab718449f5987bf70738f83e81b36baf75795bcb78bc235661874') throw new Error('SemEval table changed. Check team names and ranks against the paper.');
  if (table.length !== runs.length + 1) throw new Error('Missing SemEval results');
  return table.slice(1).map((row, i): LeaderboardRow => {
   const [rank, user, ...values] = row;
   if (Number(rank) !== i + 1 || !user || values.length !== metrics.length + 1) throw new Error('Unexpected SemEval rank or column');
   if (!values.every(v => /^(?:0[.][0-9]+|1(?:[.]0+)?)$/.test(v))) throw new Error('Invalid SemEval score');
   const [score, ...other] = values.map(Number);
   return { ...runs[i], score, metrics: Object.fromEntries(metrics.map((k, j) => [k, other[j]])) };
  });
 },
};
export default board;
