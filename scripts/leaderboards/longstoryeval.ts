import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.799.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.12839';

// Section 5.2 specifies Instruct variants for Llama 3.1 and Mixtral 8x7B
function mapModel(raw: string): string {
  const s = raw.replace(/×/g, 'x').trim();
  if (/^Llama 3\.1-70B$/i.test(s)) return 'Llama-3.1-70B-Instruct';
  if (/^Llama 3\.1-8B$/i.test(s)) return 'Llama-3.1-8B-Instruct';
  if (/^Mixtral 8x7B$/i.test(s)) return 'Mixtral-8x7B-Instruct-v0.1';
  return guardSnapshot(s);
}

export default {
  benchmark: 'longstoryeval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LongStoryEval (ACL 2025, 2025.acl-long.799, Table 2), licensed under CC BY 4.0.',
  parts: {
    plot: { name: 'Plot and Structure', group: 'Aspect', unit: 'score' },
    cha: { name: 'Characters', group: 'Aspect', unit: 'score' },
    wri: { name: 'Writing and Language', group: 'Aspect', unit: 'score' },
    wor: { name: 'World-Building and Setting', group: 'Aspect', unit: 'score' },
    the: { name: 'Themes', group: 'Aspect', unit: 'score' },
    emo: { name: 'Emotional Impact', group: 'Aspect', unit: 'score' },
    enj: { name: 'Enjoyment and Engagement', group: 'Aspect', unit: 'score' },
    exp: { name: 'Expectation Fulfillment', group: 'Aspect', unit: 'score' },
    aggregation_overall: { name: 'Aggregation-Based Overall', group: 'Strategy', unit: 'score' },
    incremental_overall: { name: 'Incremental-Updated Overall', group: 'Strategy', unit: 'score' },
  },
  headline:
    'Overall system-level Kendall correlation (x100) under the full-book Summary-Based evaluation protocol in Table 2 of the LongStoryEval paper (ACL 2025), with all eight aspect correlations plus Aggregation-Based and Incremental-Updated overall correlations reported in parts. One-Pass (Subset) is excluded. Undated GPT-4o, GPT-4o-mini, and DeepSeek-v2.5 checkpoints are guarded.',
  aliases: {
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /PLOT\s+CHA\s+WRI\s+WOR\s+THE\s+EMO\s+ENJ\s+EXP\s+Overall/i,
      /Table 2:\s*The system-level Kendall correlations/i,
      4000,
    );
    const parsed: { rawModel: string; nums: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(GPT-4o-mini|GPT-4o|DeepSeek-v2\.5|Llama 3\.1-70B|Llama 3\.1-8B|Mixtral 8[×x]7B|NovelCritique-8B)\s+((?:-?\d+\.\d+\s+){8}-?\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 9) continue;
      parsed.push({ rawModel: m[1], nums });
    }
    if (parsed.length !== 21) throw new Error(`longstoryeval: expected 21 table rows, got ${parsed.length}`);
    // Rows 0..1 = One-Pass (Subset, skip), 2..7 = Aggregation-Based, 8..13 = Incremental-Updated, 14..20 = Summary-Based.
    const aggOverall = new Map<string, number>();
    const incOverall = new Map<string, number>();
    for (let i = 2; i < 8; i++) aggOverall.set(mapModel(parsed[i].rawModel), parsed[i].nums[8]);
    for (let i = 8; i < 14; i++) incOverall.set(mapModel(parsed[i].rawModel), parsed[i].nums[8]);

    const rows: LeaderboardRow[] = [];
    for (let i = 14; i < 21; i++) {
      const model = mapModel(parsed[i].rawModel);
      const [plot, cha, wri, wor, the, emo, enj, exp, overall] = parsed[i].nums;
      const metrics: Record<string, number> = { plot, cha, wri, wor, the, emo, enj, exp };
      if (aggOverall.has(model)) metrics.aggregation_overall = aggOverall.get(model)!;
      if (incOverall.has(model)) metrics.incremental_overall = incOverall.get(model)!;
      rows.push({
        model,
        score: overall,
        metrics,
      });
    }
    if (rows.length !== 7) throw new Error(`longstoryeval: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
