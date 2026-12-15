// Organizer ranks identify the systems in the ACL paper. Its tables round some scores.
// https://aclanthology.org/2022.semeval-1.111.pdf SemEval 2022 Table 6 p. 6 and official results, Subtask A (English), table 1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const runs = [{"model":"stce · English A","submitter":"stce"},{"model":"X-PuDu · English A","submitter":"X-PuDu"},{"model":"TUG-CIC · English A","submitter":"TUG-CIC"},{"model":"Plumeria · English A","submitter":"Plumeria"},{"model":"John Thomson · English A","submitter":"John Thomson"},{"model":"Naive · English A","submitter":"Naive"},{"model":"MarSan_AI · English A","submitter":"MarSan_AI"},{"model":"LISACTeam · English A","submitter":"LISACTeam"},{"model":"LT3 · English A","submitter":"LT3"},{"model":"niksss · English A","submitter":"niksss"},{"model":"Amobee · English A","submitter":"Amobee"},{"model":"YNU-HPCC · English A","submitter":"YNU-HPCC"},{"model":"Dartmouth · English A","submitter":"Dartmouth"},{"model":"underfined · English A","submitter":"underfined"},{"model":"CS-UM6P · English A","submitter":"CS-UM6P"},{"model":"UTNLP · English A","submitter":"UTNLP"},{"model":"Jumana-Safa · English A","submitter":"Jumana-Safa"},{"model":"cnxup · English A","submitter":"cnxup"},{"model":"IISERB Brains · English A","submitter":"IISERB Brains"},{"model":"rematchka · English A","submitter":"rematchka"},{"model":"R2D2 · English A","submitter":"R2D2"},{"model":"AMI_UofA · English A","submitter":"AMI_UofA"},{"model":"Amrita-CEN · English A","submitter":"Amrita-CEN"},{"model":"DUCS · English A","submitter":"DUCS"},{"model":"Happy New Year · English A","submitter":"Happy New Year"},{"model":"Sarcastic weeps · English A","submitter":"Sarcastic weeps"},{"model":"TechSSN · English A","submitter":"TechSSN"},{"model":"NULL · English A","submitter":"NULL"},{"model":"Cyborgs · English A","submitter":"Cyborgs"},{"model":"I2C · English A","submitter":"I2C"},{"model":"MaChAmp · English A","submitter":"MaChAmp"},{"model":"ISD · English A","submitter":"ISD"},{"model":"SPDB · English A","submitter":"SPDB"},{"model":"xuyt3 · English A","submitter":"xuyt3"},{"model":"MACHON · English A (rank 35)","submitter":"MACHON"},{"model":"FII_UAIC · English A","submitter":"FII_UAIC"},{"model":"connotation_clashers · English A","submitter":"connotation_clashers"},{"model":"GetSmartMSEC · English A","submitter":"GetSmartMSEC"},{"model":"UoR-NCL · English A","submitter":"UoR-NCL"},{"model":"JCT · English A","submitter":"JCT"},{"model":"UMUTeam · English A","submitter":"UMUTeam"},{"model":"MACHON · English A (rank 42)","submitter":"MACHON"},{"model":"NARD@KGP · English A","submitter":"NARD@KGP"}];
const metrics: string[] = [];
const board: Leaderboard = {
 ...{"url":"https://sites.google.com/view/semeval2022-isarcasmeval/results","feed":"https://sites.google.com/view/semeval2022-isarcasmeval/results","headline":"The official English ranking uses sarcastic-class F1 on a 0–1 scale. Each entry represents the team’s submitted system.","terms":"The organizers publish the 2022 results on Google Sites. Abu Farha et al. identify the teams in the ACL paper (CC BY 4.0).","benchmark":"isarcasmeval-a-en"},
 async fetch() {
  const page = await fetchText(board.feed);
  const sections = Array.from(page.matchAll(/data-code="([^"]+)"/g), match => text(match[1]));
  if (sections.length !== 5) throw new Error('Expected the five SemEval rankings');
  const found = tables(sections[0]);
  if (found.length !== 1) throw new Error('Expected one standings table');
  const table = found[0].map(row => row.map(cell => cell.text));
  // Do not reassign teams if the organizers change ranks, participants or scores.
  if (createHash('sha256').update(JSON.stringify(table)).digest('hex') !== 'ecabc1477dc06aeb92d12ff36ce06afb263243aafd8feb84d2704ca0a45ac0b8') throw new Error('SemEval table changed. Check team names and ranks against the paper.');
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
