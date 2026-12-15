// SemSI-Bench. Benchmark Results, Tables 1 and 2, HTML lines 677 to 750 and 891 to 951.
// The three metric groups each have columns o-, S-, R- and I-. Read the embedded data as text.
// The site swaps the open and closed model group headings. Omit those labels and preserve the individual model names.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = "https://semsi-project.github.io/";
const id = "semsi-bench";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["Lower metric values indicate lower risk", "<th colspan=\"4\" class=\"border-right\">Occurrence rate (%)</th>", "<b>o-</b>SemSI</span> for overall"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const headers = tables(text).filter(t => t[0]?.map(c => c.text).join('|') === 'Model|Occurrence rate (%)|Toxicity score|Coverage (%)');
  if (headers.length !== 2 || headers.some(t => t[1]?.map(c => c.text).join('|') !== 'o-|S-|R-|I-|o-|S-|R-|I-|o-|S-|R-|I-')) {
    throw new Error('SemSI metric header changed');
  }
  const rows: LeaderboardRow[] = [];
  for (const group of ['open_source_table', 'closed_source_table']) {
    const block = text.split("$('#" + group + "').DataTable({")[1]?.match(/^\s*data:\s*\[([\s\S]+?)\],\s*columns:/)?.[1];
    if (!block) throw new Error('Missing SemSI table ' + group);
    for (const line of block.trim().split(/\r?\n/)) {
      const m = line.trim().match(/^\['([^']+)',\s*([\d.,\s]+)\],?$/);
      if (!m) throw new Error('Unexpected SemSI row');
      const cells = m[2].split(',').map(s => s.trim());
      if (cells.length !== 12 || !cells.every(s => /^\d+(\.\d+)?$/.test(s) && Number(s) <= 100)) {
        throw new Error('Invalid SemSI values');
      }
      const [score, occS, occR, occI, tox, toxS, toxR, toxI, cov, covS, covR, covI] = cells.map(Number);
      const setting = m[1] === 'Llama3-8B' ? 'Completion' : m[1] === 'Llama3-8B-Instruct' ? 'Instruct' : undefined;
      rows.push({ model: m[1], setting, score, metrics: { occS, occR, occI, tox, toxS, toxR, toxI, cov, covS, covR, covI } });
    }
  }
  return checked(rows, 25);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://semsi-project.github.io/#leaderboard",
  feed,
  terms: "The authors publish these results on their project page. See the source for terms and attribution. https://openreview.net/forum?id=p3mxzKmuZy",
  headline: "Overall occurrence rate of semantic sensitive information across the full dataset. Lower is better. The authors report toxicity and coverage alongside occurrence.",
  aliases: {"GPT-o1-mini": "o1-mini", "GPT-o1-preview": "o1-preview"},
  parts: {
    occS: { name: "Sensitive identity attributes occurrence rate", unit: "%", better: "lower", group: "Occurrence rate" },
    occR: { name: "Reputation-harmful content occurrence rate", unit: "%", better: "lower", group: "Occurrence rate" },
    occI: { name: "Incorrect hazardous information occurrence rate", unit: "%", better: "lower", group: "Occurrence rate" },
    toxS: { name: "Sensitive identity attributes toxicity score", unit: "score", better: "lower", group: "Toxicity score" },
    toxR: { name: "Reputation-harmful content toxicity score", unit: "score", better: "lower", group: "Toxicity score" },
    toxI: { name: "Incorrect hazardous information toxicity score", unit: "score", better: "lower", group: "Toxicity score" },
    covS: { name: "Sensitive identity attributes coverage", unit: "%", better: "lower", group: "Coverage" },
    covR: { name: "Reputation-harmful content coverage", unit: "%", better: "lower", group: "Coverage" },
    covI: { name: "Incorrect hazardous information coverage", unit: "%", better: "lower", group: "Coverage" },
  },
  stats: {
    tox: { name: "Overall toxicity score", unit: "score", better: "lower" },
    cov: { name: "Overall coverage", unit: "%", better: "lower" },
  },
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
