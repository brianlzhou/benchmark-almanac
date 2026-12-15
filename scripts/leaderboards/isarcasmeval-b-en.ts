// Organizer ranks identify the systems in the ACL paper. Its tables round some scores.
// https://aclanthology.org/2022.semeval-1.111.pdf SemEval 2022 Table 11 p. 13 and official results, Subtask B (English), table 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const runs = [{"model":"PALI-NLP · English B","submitter":"PALI-NLP"},{"model":"CS-UM6P · English B","submitter":"CS-UM6P"},{"model":"MaChAmp · English B","submitter":"MaChAmp"},{"model":"Naive · English B","submitter":"Naive"},{"model":"X-PuDu · English B","submitter":"X-PuDu"},{"model":"Plumeria · English B","submitter":"Plumeria"},{"model":"R2D2 · English B","submitter":"R2D2"},{"model":"IISERB Brains · English B","submitter":"IISERB Brains"},{"model":"MarSan_AI · English B","submitter":"MarSan_AI"},{"model":"I2C · English B","submitter":"I2C"},{"model":"YNU-HPCC · English B","submitter":"YNU-HPCC"},{"model":"John Thomson · English B","submitter":"John Thomson"},{"model":"AMI_UofA · English B","submitter":"AMI_UofA"},{"model":"Dartmouth · English B","submitter":"Dartmouth"},{"model":"Amrita-CEN · English B","submitter":"Amrita-CEN"},{"model":"rematchka · English B","submitter":"rematchka"},{"model":"TechSSN · English B","submitter":"TechSSN"},{"model":"NARD@KGP · English B","submitter":"NARD@KGP"},{"model":"GetSmartMSEC · English B","submitter":"GetSmartMSEC"},{"model":"niksss · English B","submitter":"niksss"},{"model":"Suhaib-Aburaidah · English B","submitter":"Suhaib-Aburaidah"},{"model":"Sarcastic weeps · English B","submitter":"Sarcastic weeps"}];
const metrics: string[] = ["sarcasm","irony","satire","understatement","overstatement","rhetorical"];
const board: Leaderboard = {
 ...{"url":"https://sites.google.com/view/semeval2022-isarcasmeval/results","feed":"https://sites.google.com/view/semeval2022-isarcasmeval/results","headline":"The official English ranking uses macro F1 on a 0–1 scale. Each entry represents the team’s submitted system.","parts":{"sarcasm":{"name":"Sarcasm","unit":"score","better":"higher"},"irony":{"name":"Irony","unit":"score","better":"higher"},"satire":{"name":"Satire","unit":"score","better":"higher"},"understatement":{"name":"Understatement","unit":"score","better":"higher"},"overstatement":{"name":"Overstatement","unit":"score","better":"higher"},"rhetorical":{"name":"Rhetorical question","unit":"score","better":"higher"}},"terms":"The organizers publish the 2022 results on Google Sites. Abu Farha et al. identify the teams in the ACL paper (CC BY 4.0).","benchmark":"isarcasmeval-b-en"},
 async fetch() {
  const page = await fetchText(board.feed);
  const sections = Array.from(page.matchAll(/data-code="([^"]+)"/g), match => text(match[1]));
  if (sections.length !== 5) throw new Error('Expected the five SemEval rankings');
  const found = tables(sections[2]);
  if (found.length !== 1) throw new Error('Expected one standings table');
  const table = found[0].map(row => row.map(cell => cell.text));
  // Do not reassign teams if the organizers change ranks, participants or scores.
  if (createHash('sha256').update(JSON.stringify(table)).digest('hex') !== '533da72e2b383b1e785670d9b4469bb2bcb812a861516aff4b8eeaa2e9e3e79b') throw new Error('SemEval table changed. Check team names and ranks against the paper.');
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
