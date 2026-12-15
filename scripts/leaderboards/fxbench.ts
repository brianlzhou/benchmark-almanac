// fxBench. Authors’ README, Updated results (November 2026), lines 55–72.
// Read the nine representations and nine models in the authors’ November update. Each cell covers the full test.
// The paper provides the first two reference columns. The single-run statement applies to the seven newer models.
// Keep the separate oracle ladder out of the model ranking.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://raw.githubusercontent.com/SANKET7738/fxbench/HEAD/README.md";
const id = "fxbench";

export function parsePaper(text: string): LeaderboardRow[] {
  for (const field of ["NeurIPS 2026", "https://neurips.cc/virtual/2026/poster/139181", "## Updated results (November 2026)", "evaluated on all 503 FxBench examples", "with a single run per model", "ACC is abstain-aware accuracy (%)", "Oracle ladder (ACC, %):"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const block = text.split('## Updated results (November 2026)')[1]?.split('Oracle ladder (ACC, %):')[0];
  const table = block?.split(/\r?\n/).filter(s=>s.startsWith('|')).map(s=>s.trim().slice(1,-1).split('|').map(s=>s.trim())) ?? [];
  const [header,,...data] = table;
  const models = ["GPT-5.2", "Sonnet 4.6", "GPT-6.2 Astra", "Sonnet 5.5", "Gemini 4 Neon", "GPT-6.2 Sol", "Opus 5.5", "Fable 5.2", "Gemini 4 Argon"];
  const names = ["HTML", "CSV", "JSON", "Markdown", "Pipe-delimited", "Viewport", "SpreadsheetCoder", "SheetCompressor", "Minisheet"];
  if (header?.[0]!=='Representation' || header.slice(1).join('|')!==models.map((m,j)=>j<2?m+' (paper)':m).join('|') ||
      data.map(r=>r[0]).join('|')!==names.join('|')) throw new Error('fxBench columns or settings changed');
  const rows: LeaderboardRow[] = data.flatMap(([setting,...scores])=>{
    if (scores.length!==models.length || !scores.every(s=>/^\d+\.\d$/.test(s) && Number(s)<=100)) throw new Error('Invalid fxBench accuracy');
    return scores.map((s,j)=>({model:models[j],setting,score:Number(s),trials:j>=2?1:undefined}));
  });
  return checked(rows, 81);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://github.com/SANKET7738/fxbench#updated-results-november-2026",
  feed,
  terms: "The authors provide the FxBench results under CC BY-SA 4.0 and their source code under the MIT license. https://github.com/SANKET7738/fxbench#licenses",
  headline: "Abstention-aware formula accuracy on all 503 examples. Each setting changes how the workbook is shown. The authors report a single run for each newer model.",
  aliases: {"Sonnet 4.6": "claude-sonnet-4-6", "Sonnet 5.5": "claude-sonnet-5-5", "Opus 5.5": "claude-opus-5-5", "Fable 5.2": "claude-fable-5-2"},
  async fetch() {
    return parsePaper(await fetchText(feed));
  },
} satisfies Leaderboard;
