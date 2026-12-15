// Organizer ranks identify the systems in the ACL paper. Its tables round some scores.
// https://aclanthology.org/2022.semeval-1.111.pdf SemEval 2022 Table 10 p. 8 and official results, Subtask C (Arabic), table 5.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const runs = [{"model":"Naive · Arabic C","submitter":"Naive"},{"model":"HIGH-TECH Team · Arabic C","submitter":"HIGH-TECH Team"},{"model":"MarSan_AI · Arabic C","submitter":"MarSan_AI"},{"model":"Plumeria · Arabic C","submitter":"Plumeria"},{"model":"X-PuDu · Arabic C","submitter":"X-PuDu"},{"model":"rematchka · Arabic C","submitter":"rematchka"},{"model":"CS-UM6P · Arabic C","submitter":"CS-UM6P"},{"model":"YNU-HPCC · Arabic C","submitter":"YNU-HPCC"},{"model":"AlexU-AL · Arabic C","submitter":"AlexU-AL"},{"model":"Dartmouth · Arabic C","submitter":"Dartmouth"},{"model":"NARD@KGP · Arabic C","submitter":"NARD@KGP"},{"model":"Sarcastic weeps · Arabic C","submitter":"Sarcastic weeps"},{"model":"MaChAmp · Arabic C","submitter":"MaChAmp"}];
const metrics: string[] = ["fscore"];
const board: Leaderboard = {
 ...{"url":"https://sites.google.com/view/semeval2022-isarcasmeval/results","feed":"https://sites.google.com/view/semeval2022-isarcasmeval/results","headline":"The official Arabic ranking uses accuracy on a 0–1 scale. Each entry represents the team’s submitted system.","stats":{"fscore":{"name":"F-score","unit":"score","better":"higher"}},"terms":"The organizers publish the 2022 results on Google Sites. Abu Farha et al. identify the teams in the ACL paper (CC BY 4.0).","benchmark":"isarcasmeval-c-ar"},
 async fetch() {
  const page = await fetchText(board.feed);
  const sections = Array.from(page.matchAll(/data-code="([^"]+)"/g), match => text(match[1]));
  if (sections.length !== 5) throw new Error('Expected the five SemEval rankings');
  const found = tables(sections[4]);
  if (found.length !== 1) throw new Error('Expected one standings table');
  const table = found[0].map(row => row.map(cell => cell.text));
  // Do not reassign teams if the organizers change ranks, participants or scores.
  if (createHash('sha256').update(JSON.stringify(table)).digest('hex') !== 'f253bc898476516cc6348af020ce8fee51254658e76d27d5d72e48b9e3f2aaa2') throw new Error('SemEval table changed. Check team names and ranks against the paper.');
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
