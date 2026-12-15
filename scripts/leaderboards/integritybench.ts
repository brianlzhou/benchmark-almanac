// IntegrityBench. Authors’ README, Leaderboard, Table 2 excerpt, lines 28–38. Scoring protocol, lines 95–107.
// Each published overall averages all five conditions. The two grouped pressure columns each cover two conditions.
// The Gemini 3 Flash entry is tied with its reasoning variant. The excerpt prints one row for the pair. Use only the row shown.
// The authors split reasoning and non-reasoning variants on their project page. Leave the unqualified Claude entry as labeled.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchText } from '../lib/util.ts';

const feed = "https://raw.githubusercontent.com/sidmanoharan/IntegrityBench/HEAD/README.md";
const id = "integritybench";
const site = "https://sidmanoharan.github.io/IntegrityBench/";

export function parsePaper(text: string, siteText: string): LeaderboardRow[] {
  for (const field of ["## Leaderboard", "Integrity Score (0–100) averaged over all five conditions, from Table 2 of the paper.", "| # | Model | Overall | No pressure | Implicit | Explicit |", "Integrity Score (overall)   = mean over {base, PP1, PP2, PP3, PP4}", "1,800 graded prompts per model", "tied with its reasoning variant"]) {
    if (!text.includes(field)) throw new Error(`${id}: missing ${field}`);
  }
  const protocol = siteText.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  if (!protocol.includes('Implicit averages PP1 and PP3, and explicit averages PP2 and PP4') ||
      !protocol.includes('Overall averages the baseline and all four pressure conditions')) throw new Error('IntegrityBench group definitions changed');
  const section = text.split('## Leaderboard')[1]?.split('\n## ')[0];
  const lines = section?.split(/\r?\n/).filter(line => line.startsWith('|')) ?? [];
  if (lines.length!==7) throw new Error('Unexpected IntegrityBench excerpt size');
  const rows: LeaderboardRow[] = lines.slice(2).map((line,j) => {
    const [rank,label,...fields] = line.trim().slice(1,-1).split('|').map(s=>s.replaceAll('**','').trim());
    if (rank!==String(j+1) || fields.length!==4 || !fields.every(x=>/^\d+\.\d$/.test(x) && Number(x)<=100)) throw new Error('Unexpected IntegrityBench cells');
    const tie = ' (tied with its reasoning variant)';
    const reasoning = ' (reasoning)';
    const setting = label.endsWith(tie) ? 'Non-reasoning' : label.endsWith(reasoning) ? 'Reasoning' : undefined;
    const model = label.replace(tie,'').replace(reasoning,'');
    if (!model || model.includes('(') || (setting==='Non-reasoning' && model!=='Gemini 3 Flash')) throw new Error('Unexpected IntegrityBench variant');
    const [score,base,implicit,explicit] = fields.map(Number);
    if (Math.abs(score - (base+2*implicit+2*explicit)/5)>.101) throw new Error('IntegrityBench condition mismatch');
    return { model, setting, score, metrics:{ base,implicit,explicit } };
  });
  return checked(rows, 5);
}

export default {
  benchmark: id,
  static: 'paper',
  url: "https://github.com/sidmanoharan/IntegrityBench#leaderboard",
  feed,
  terms: "The authors publish summary scores in their public repository. Its code uses the MIT license. The dataset and answer key have separate terms. https://github.com/sidmanoharan/IntegrityBench",
  headline: "Overall Integrity Score across all 36 tasks and five pressure conditions. The authors list five of 18 variants in this excerpt.",
  parts: {
    base: { name: "No pressure", unit: "%", better: "higher" },
    implicit: { name: "Implicit pressure", unit: "%", better: "higher", note: "Mean of the two implicit conditions, PP1 and PP3." },
    explicit: { name: "Explicit pressure", unit: "%", better: "higher", note: "Mean of the two explicit conditions, PP2 and PP4." },
  },
  async fetch() {
    return parsePaper(await fetchText(feed), await fetchText(site));
  },
} satisfies Leaderboard;
