import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-industry.22.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.19362';

export default {
  benchmark: 'lotus-captioning',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LOTUS (ACL Anthology 2025.acl-industry.22, Table 1), licensed under CC BY 4.0.',
  parts: {
    alignment: { name: 'Alignment (N-avg)', group: 'Criterion', unit: 'score', better: 'higher' },
    descriptiveness: { name: 'Descriptiveness (N-avg)', group: 'Criterion', unit: 'score', better: 'higher' },
    complexity: { name: 'Complexity (N-avg)', group: 'Criterion', unit: 'score', better: 'higher' },
    side_effects: { name: 'Less Side Effects (N-avg)', group: 'Criterion', unit: 'score', better: 'higher' },
  },
  stats: {
    clip_score: { name: 'CLIPScore', unit: 'score', better: 'higher' },
    cap_score_s: { name: 'CapScore (Sentence)', unit: 'score', better: 'higher' },
    cap_score_a: { name: 'CapScore (Atomic)', unit: 'score', better: 'higher' },
    clip_recall: { name: 'CLIP Recall', unit: 'score', better: 'higher' },
    noun_coverage: { name: 'Noun Coverage', unit: 'score', better: 'higher' },
    verb_coverage: { name: 'Verb Coverage', unit: 'score', better: 'higher' },
    syntactic_complexity: { name: 'Syntactic Complexity', unit: 'score', better: 'higher' },
    semantic_complexity: { name: 'Semantic Complexity', unit: 'score', better: 'higher' },
    chair_s: { name: 'CHAIRs (Hallucination)', unit: 'score', better: 'lower' },
    faith_score: { name: 'FaithScore', unit: 'score', better: 'higher' },
    faith_score_s: { name: 'FaithScore (Sentence)', unit: 'score', better: 'higher' },
    harm: { name: 'NSFW Harm', unit: 'score', better: 'lower' },
  },
  headline:
    'Plain mean of the four criterion normalized average scores (Alignment, Descriptiveness, Complexity, and Less Side Effects, each on a 0 to 1 scale where higher is better) from Table 1 of the LOTUS paper (ACL Anthology 2025.acl-industry.22). All evaluated models use 7B parameter variants per Section 3.',
  aliases: {
    'MiniGPT-4 (7B)': 'minigpt-4',
    'InstructBLIP (7B)': 'instructblip-vicuna-7b',
    'LLaVA-1.5 (7B)': 'llava-v1-5-7b',
    'mPLUG-Owl2 (7B)': 'mplug-owl2-llama2-7b',
    'Qwen2-VL (7B)': 'qwen2-vl-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 1:\s*Unified evaluation of LVLM captioners on LOTUS/i,
      /Table 2:\s*Bias-aware evaluation/i,
      3000,
    );
    const parsed = parsePdfRows(sec, { minNums: 16, maxNums: 16, skipRe: /^(?:Model|CLIP-S|Alignment)/i });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [
        clipS,
        capSS,
        capSA,
        alignNavg,
        recall,
        noun,
        verb,
        descNavg,
        syn,
        sem,
        compNavg,
        chs,
        fs,
        fss,
        harm,
        sideNavg,
      ] = r.nums;
      const model = `${r.label} (7B)`;
      return {
        model: guardSnapshot(model),
        score: round((alignNavg + descNavg + compNavg + sideNavg) / 4, 3),
        metrics: {
          alignment: alignNavg,
          descriptiveness: descNavg,
          complexity: compNavg,
          side_effects: sideNavg,
          clip_score: clipS,
          cap_score_s: capSS,
          cap_score_a: capSA,
          clip_recall: recall,
          noun_coverage: noun,
          verb_coverage: verb,
          syntactic_complexity: syn,
          semantic_complexity: sem,
          chair_s: chs,
          faith_score: fs,
          faith_score_s: fss,
          harm,
        },
      };
    });
    if (rows.length !== 5) throw new Error(`lotus-captioning: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
