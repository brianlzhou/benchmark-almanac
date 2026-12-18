// Mercor's December 2026 paper. The website can change independently and is never read here.
// Table 4 ranks the public set. Table 2 checks its score and uncertainty against the
// independent private set. Table 5 prices one attempt, excluding the grader.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import { pdfTextFromBytes } from '../lib/boards/pdf-text.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const paper = 'https://cdn.sanity.io/files/h6s14f4z/production/3e1de4b8b88beab45edff6c4342989a35483788b.pdf';
const sha256 = 'f91a6afdeb0be7af2ce4bb140f601613aff8165609ec703621b12320dfbbbfcc';
const harness = 'ReAct Toolbelt';
const count = 17;

function requireMatch(ok: unknown, context: string): asserts ok {
  if (!ok) throw new Error('APEX-Agents Pro needs review: ' + context);
}

// Table 2 and Table 4 occupy the right column. Use the header position so that the
// other column cannot introduce a model name, number or fragment of a sentence.
function table(page: string, header: string, pattern: RegExp): string[][] {
  const lines = page.split(/\r?\n/);
  const headers = lines.map((s, i) => s.trim().replace(/\s+/g, ' ') === header ? i : -1).filter(i => i >= 0);
  requireMatch(headers.length === 1, header);
  const x = lines[headers[0]].indexOf('Model');
  const rows: string[][] = [];
  for (const line of lines.slice(headers[0] + 1)) {
    const text = line.slice(x).trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const fields = text.match(pattern);
    if (fields) rows.push(fields.slice(1));
  }
  requireMatch(rows.length === count, header + ' row count');
  return rows;
}

export function parseApexPro(text: string): LeaderboardRow[] {
  const pages = text.replace(/−/g, '-').trimEnd().split('\f');
  requireMatch(pages.length === 13 && pages[0].includes('December 2026') &&
    pages[11].includes('Table 4. Results on the APEX-Agents Pro public set (100') &&
    pages[12].includes('Table 5. Average tokens and cost per run on the public set,'), 'edition or sample');
  const split = table(pages[6], 'Model Public Rank Private Rank Δ',
    /^(.+?) (\d+\.\d) ± (\d+\.\d) (\d+) (\d+\.\d) ± (\d+\.\d) (\d+) ([+-]?\d+\.\d) ± (\d+\.\d)$/);
  const main = table(pages[11], 'Model Setting Critical Criteria (%)',
    /^(.+?) (Max|xHigh|High) (\d+\.\d) ± (\d+\.\d)$/);
  const usage = table(pages[12], 'Model Score (%) Tokens (M) Cost ($)',
    /^(.+?) (\d+\.\d) (\d+\.\d\d) (\d+\.\d\d)$/);
  const seen = new Set<string>();
  const privateScores = new Map<number, number>();
  const rows = main.map(([model, setting, score, margin], i) => {
    const [label, value, spread, rank, heldOut, heldOutSpread, privateRank, delta, deltaSpread] = split[i];
    const [name, repeated, tokens, usd] = usage[i];
    requireMatch(!seen.has(model) && label === model && name === model, 'model ' + (i + 1));
    seen.add(model);
    requireMatch(score === value && value === repeated && margin === spread && +rank === i + 1, model + ' public results');
    requireMatch(+privateRank >= 1 && +privateRank <= count && !privateScores.has(+privateRank), model + ' private rank');
    privateScores.set(+privateRank, +heldOut);
    // The authors rounded each number separately. Keep their signed difference.
    requireMatch(Math.abs(+score - +heldOut - +delta) < 0.151, model + ' public minus private');
    requireMatch([score, heldOut, margin, heldOutSpread, deltaSpread].every(s => +s <= 100) &&
      [tokens, usd].every(s => Number.isFinite(+s) && +s > 0), model + ' range');
    requireMatch(i === 0 || +main[i - 1][2] > +score, model + ' public order');
    // The tokens column in the Almanac is output only. Mercor counts input and output.
    // The paper prints ± values. Do not infer interval endpoints from rounded values.
    return { model, setting, harness, score: +score, trials: 4, cost: +usd, metrics: {
      publicMargin: +margin, totalTokensMillions: +tokens, privateScore: +heldOut, privateMargin: +heldOutSpread,
    } };
  });
  for (let i = 2; i <= count; i++)
    requireMatch(privateScores.get(i - 1)! > privateScores.get(i)!, 'private order');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'apex-agents-pro',
  static: 'paper',
  url: paper + '#page=12',
  feed: paper,
  terms: 'Mercor, APEX-Agents Pro (December 2026), Tables 2, 4 and 5. The reader uses only the public research PDF.',
  headline: 'Mercor averages four attempts per task, then all 100 public tasks. A missed critical criterion makes that attempt score zero.',
  reference: [harness],
  parts: { privateScore: { name: 'Private set', group: 'Evaluation set', note: '100 tasks in separate simulated companies.' } },
  measures: { privateScore: 'private' },
  stats: {
    cost: { name: 'Cost per attempt', unit: 'usd', better: 'lower', note: 'Mean cost per public task attempt, excluding grading. Figure 1 dates the token prices to December 15, 2026.' },
    totalTokensMillions: { name: 'Tokens per attempt', unit: 'millions', better: 'lower', note: 'Mean input plus output tokens for one public task attempt.' },
    publicMargin: { name: 'Public 95% margin', unit: 'score', note: 'Percentage points from a task-level cluster bootstrap with 10,000 samples.' },
    privateMargin: { name: 'Private 95% margin', unit: 'score', note: 'Percentage points from a separate task-level cluster bootstrap with 10,000 samples.' },
  },
  async fetch() {
    const bytes = await fetchBytes(paper, { redirect: 'error' });
    requireMatch(createHash('sha256').update(new Uint8Array(bytes)).digest('hex') === sha256, 'PDF edition');
    const rows = parseApexPro(pdfTextFromBytes(bytes));
    // Guard against text-extractor drift even when the file is unchanged.
    requireMatch(createHash('sha256').update(JSON.stringify(rows)).digest('hex') ===
      '041bb5f9e01763c6b291e7a40e01051cf6b2f30ec4e39b6bab8fd1d004eaf8f1', 'parsed results');
    return rows;
  },
};
export default board;
