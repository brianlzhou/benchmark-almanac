// Organizer ranks identify the systems in the ACL paper. Its tables round some scores.
// https://aclanthology.org/2022.semeval-1.111.pdf SemEval 2022 Table 9 p. 8 and official results, Subtask C (English), table 4.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const runs = [{"model":"X-PuDu · English C","submitter":"X-PuDu"},{"model":"Naive · English C","submitter":"Naive"},{"model":"YNU-HPCC · English C","submitter":"YNU-HPCC"},{"model":"Plumeria · English C","submitter":"Plumeria"},{"model":"LISACTeam · English C","submitter":"LISACTeam"},{"model":"UTNLP · English C","submitter":"UTNLP"},{"model":"MarSan_AI · English C","submitter":"MarSan_AI"},{"model":"R2D2 · English C","submitter":"R2D2"},{"model":"NARD@KGP · English C","submitter":"NARD@KGP"},{"model":"rematchka · English C","submitter":"rematchka"},{"model":"CS-UM6P · English C","submitter":"CS-UM6P"},{"model":"Dartmouth · English C","submitter":"Dartmouth"},{"model":"IISERB Brains · English C","submitter":"IISERB Brains"},{"model":"Sarcastic weeps · English C","submitter":"Sarcastic weeps"},{"model":"GetSmartMSEC · English C","submitter":"GetSmartMSEC"},{"model":"MaChAmp · English C","submitter":"MaChAmp"}];
const metrics: string[] = ["fscore"];
const board: Leaderboard = {
 ...{"url":"https://sites.google.com/view/semeval2022-isarcasmeval/results","feed":"https://sites.google.com/view/semeval2022-isarcasmeval/results","headline":"The official English ranking uses accuracy on a 0–1 scale. Each entry represents the team’s submitted system.","stats":{"fscore":{"name":"F-score","unit":"score","better":"higher"}},"terms":"The organizers publish the 2022 results on Google Sites. Abu Farha et al. identify the teams in the ACL paper (CC BY 4.0).","benchmark":"isarcasmeval-c-en"},
 async fetch() {
  const page = await fetchText(board.feed);
  const sections = Array.from(page.matchAll(/data-code="([^"]+)"/g), match => text(match[1]));
  if (sections.length !== 5) throw new Error('Expected the five SemEval rankings');
  const found = tables(sections[3]);
  if (found.length !== 1) throw new Error('Expected one standings table');
  const table = found[0].map(row => row.map(cell => cell.text));
  // Do not reassign teams if the organizers change ranks, participants or scores.
  if (createHash('sha256').update(JSON.stringify(table)).digest('hex') !== 'cbfa448e7d3110c48259a0a28c163a74637c58eaf105eb3e2db0a8627656501c') throw new Error('SemEval table changed. Check team names and ranks against the paper.');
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
