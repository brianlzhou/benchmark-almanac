// isiXhosa Speech AI compares transcribers on the Soapies isiXhosa and English test clips.
// The results table identifies character error rate as the headline and reports word error rate alongside it.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://raw.githubusercontent.com/2Ntlaks/isixhosa-speech-ai/main/README.md";
const board: Leaderboard = {
  benchmark: "south-african-code-switched-soap-opera-speech",
  url: "https://github.com/2Ntlaks/isixhosa-speech-ai",
  feed,
  terms: "Use the populated Soapies results for the 391-clip isiXhosa and English subset. The repository uses the MIT license. The recordings are for research only. The raw file host has no robots.txt.",
  host: 'isiXhosa Speech AI',
  stats: {
    wer: { name: 'Word error rate', unit: '%', better: 'lower', note: 'Percentage of words transcribed incorrectly.' },
  },
  async fetch() { return soapiesRows(await fetchText(feed)); },
};

export function soapiesRows(markdown: string) {
  const candidates = markdownTables(markdown).filter(t => t[0]?.some(c => c.startsWith('Soapies TV')));
  const table = candidates[0];
  if (candidates.length !== 1 || !markdown.includes('CER % / WER %') || table[0][0] !== 'Model' || table[0][1] !== 'Run')
    throw new Error('Missing Soapies comparison');
  const cells = table[0].filter(c => c.startsWith('Soapies TV'));
  if (cells.length !== 1 || !cells[0].includes('391 mixed clips')) throw new Error('Unexpected Soapies test set');
  const col = table[0].indexOf(cells[0]);
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const row of table.slice(1)) {
    if (row.length !== table[0].length) throw new Error('Misaligned Soapies row');
    if (/^[-–—]$/.test(row[col])) continue;
    const rates = row[col].match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
    const runs = row[1].split(' / ');
    // R-0034 explicitly reports the Meta CTC result for all 391 clips.
    const run = runs.length === 1 ? runs[0] : row[0] === 'Meta Omnilingual CTC 1B v2' && runs.join('/') === 'R-0034/R-0042' ? 'R-0034' : '';
    if (!rates || !row[0] || !/^R-\d+$/.test(run) || seen.has(run)) throw new Error('Unclear Soapies run or error rates');
    seen.add(run);
    rows.push({ model: row[0], score: Number(rates[1]), metrics: { wer: Number(rates[2]) },
      setting: run, link: 'https://github.com/2Ntlaks/isixhosa-speech-ai/blob/main/runs/' + run + '/run.md' });
  }
  if (rows.length < 6) throw new Error('Missing Soapies results');
  return rows;
}
export default board;
