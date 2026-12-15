import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.151.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.10691';

function canonicalModel(raw: string): string {
  const s = raw.trim();
  if (/^LlaVA-Video-72B$/i.test(s)) return 'LLaVA-Video-72B';
  if (/^LLaVA-Video-7B$/i.test(s)) return 'LLaVA-Video-7B';
  if (/^LlaVa-OV-7B$/i.test(s) || /^LLaVA-ov-7B$/i.test(s)) return 'LLaVA-OneVision-7B';
  if (/^VideoLL?ama3-8B$/i.test(s)) return 'VideoLLaMA3-8B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'cover-video-reasoning',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from COVER (ACL Anthology 2025.findings-acl.151, Tables 2 and 3), licensed under CC BY 4.0.',
  headline:
    'Unweighted mean of original (oriacc), counterfactual (cfacc), and sub-question (subacc) accuracies (%) from Table 2 across 16 MLLMs sampled at 16 frames, with per-question-type accuracies and Table 3 quadrant counterfactual accuracies in parts. Undated GPT-4o, GPT-4o-mini, Claude 3.5 Sonnet, Gemini 1.5 Pro/Flash, and Gemini 2.0 Flash snapshots are guarded.',
  aliases: {
    'InternVL2.5-78B': 'internvl2-5-78b',
    'InternVL2.5-26B': 'internvl2-5-26b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
  },
  parts: {
    oriAcc: { name: 'Original Questions (oriacc)', group: 'Question Type' },
    cfAcc: { name: 'Counterfactual Questions (cfacc)', group: 'Question Type' },
    subAcc: { name: 'Sub-Questions (subacc)', group: 'Question Type' },
    acCf: { name: 'Abstract Cognition (A&C cfacc)', group: 'Quadrant Counterfactual' },
    ccCf: { name: 'Concrete Cognition (C&C cfacc)', group: 'Quadrant Counterfactual' },
    cpCf: { name: 'Concrete Perception (C&P cfacc)', group: 'Quadrant Counterfactual' },
    apCf: { name: 'Abstract Perception (A&P cfacc)', group: 'Quadrant Counterfactual' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Table 2: left column of two-column layout (oriacc, cfacc, subacc)
    const sec2 = sliceBetween(
      text,
      /oriacc\s+cfacc\s+subacc/i,
      /Table 2:\s*General assessment results of COVER/i,
      5000,
    );
    const t2 = parsePdfRows(sec2, { minNums: 3, maxNums: 3, maxLineWidth: 55 });

    // Table 3: full-width 12 columns (A&C, C&C, C&P, A&P x ori/cf/sub)
    const sec3 = sliceBetween(
      text,
      /A&C\s*\(%\)\s+C&C\s*\(%\)\s+C&P\s*\(%\)\s+A&P\s*\(%\)/i,
      /Table 3:\s*Performance of MLLMs on COVER/i,
      6000,
    );
    const t3 = parsePdfRows(sec3, { minNums: 12, maxNums: 12 });

    const quadByModel = new Map<string, number[]>();
    for (const r of t3) {
      quadByModel.set(canonicalModel(r.label), r.nums);
    }

    if (t2.length !== 16) {
      throw new Error(`cover-video-reasoning: expected 16 rows in Table 2, got ${t2.length}`);
    }

    return t2.map((r) => {
      const model = canonicalModel(r.label);
      const [oriAcc, cfAcc, subAcc] = r.nums;
      const metrics: Record<string, number> = { oriAcc, cfAcc, subAcc };
      const q = quadByModel.get(model);
      if (q && q.length === 12) {
        metrics.acCf = q[1];
        metrics.ccCf = q[4];
        metrics.cpCf = q[7];
        metrics.apCf = q[10];
      }
      return {
        model,
        score: round((oriAcc + cfAcc + subAcc) / 3, 2),
        metrics,
      };
    });
  },
} satisfies Leaderboard;
