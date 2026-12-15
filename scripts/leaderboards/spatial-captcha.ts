// Spatial CAPTCHA. UI-Venus-2 Technical Report, Table 5, Spatial-CAPTCHA-Bench column.
// Use the complete Spatial-CAPTCHA-Bench column only. The other four datasets have their own protocols.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';

const feed = "https://arxiv.org/html/2609.00028";
const id = "spatial-captcha";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["id=\"S4.T5\"", "Pass@1 percentages", "complete 1,050-example", "Spatial-CAPTCHA-Bench"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const header = 'Models|VenusBench-CAPTCHA|MCA-Bench|Spatial-CAPTCHA-Bench|NextGen-CAPTCHAs|Open CaptchaWorld';
  const tables = flatInlinePaperTables(text).filter(t => t[0]?.join('|').replace(/- /g, '-') === header);
  if (tables.length !== 1 || tables[0].length !== 10) throw new Error('Spatial-CAPTCHA-Bench column changed');
  const rows: LeaderboardRow[] = [];
  for (const r of tables[0].slice(1)) {
    if (r[0] === 'General VLMs' || r[0] === 'Ours') continue;
    if (r.length !== 6 || !/^\d+\.\d$/.test(r[3]) || Number(r[3]) > 100) throw new Error('Invalid Spatial CAPTCHA result');
    const model = r[0].replace(/ \( [^()]+ \)$/, '');
    rows.push({ model, setting: 'Pass@1', score: Number(r[3]) });
  }
  return checked(rows, 7);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://arxiv.org/html/2609.00028#S4.T5",
  feed,
  terms: "Published results from UI-Venus-2 Technical Report, Table 5, Spatial-CAPTCHA-Bench column at https://arxiv.org/html/2609.00028. See the authors’ paper for terms and attribution.",
  headline: "Pass@1 accuracy across all 1,050 Spatial-CAPTCHA-Bench examples. The technical report compares seven vision-language models.",
  host: "UI-Venus-2 authors",
  async fetch() {
    return parsePaper(await paperHtml(feed));
  },
} satisfies Leaderboard;
