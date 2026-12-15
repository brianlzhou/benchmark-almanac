import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1428.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.09988';

const BASE_MODELS = [
  'Gemini-1.0-Pro-Vision',
  'Gemini-1.5-Pro-001',
  'GPT-4-0613',
  'GPT-4o-2024-08-06',
  'GPT-4-Turbo-2024-04-09',
  'Qwen2.5-VL (size unspecified)',
  'InternVL3 (size unspecified)',
  'LLaVA (size unspecified)',
];

function extractRowTokens(sec: string, pattern: RegExp): (number | undefined)[] {
  const m = sec.match(pattern);
  if (!m) throw new Error(`editinspector: row not found (${pattern})`);
  return m[1]
    .trim()
    .split(/\s+/)
    .map((tok) => (tok === '-' ? undefined : Number(tok.replace(/%$/, ''))));
}

export default {
  benchmark: 'editinspector',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from EditInspector (ACL Anthology 2025.acl-long.1428, Table 3), licensed under CC BY 4.0.',
  headline:
    'Plain mean accuracy (%) across all five Edit Inspector verification questions (Edit Accuracy, Contextual Consistency, Technical Precision, Artifacts, and Difference Caption Accuracy) for the eight zero-shot VLMs in Table 3, paired with Difference Caption Generation stats. Appendix A.12 specifies GPT-4o (2024-08-06), GPT-4 Turbo (2024-04-09), GPT-4 (0613), Gemini 1.5 Pro (001), and Gemini 1.0 Pro (001) Vision. Parameter sizes for Qwen2.5-VL, InternVL3, and LLaVA are not disclosed and are kept unaliased.',
  parts: {
    edit_accuracy: { name: 'Edit Accuracy', unit: '%', better: 'higher' },
    contextual_consistency: { name: 'Contextual Consistency', unit: '%', better: 'higher' },
    technical_precision: { name: 'Technical Precision', unit: '%', better: 'higher' },
    artifacts: { name: 'Artifacts', unit: '%', better: 'higher' },
    diff_caption_acc: { name: 'Difference Caption Acc', unit: '%', better: 'higher' },
  },
  stats: {
    main_diff: { name: 'Main Difference Acc', unit: '%', better: 'higher' },
    model_precision: { name: 'Model Precision (MP)', unit: '%', better: 'higher' },
    model_precision_soft: { name: 'Soft Model Precision (MPsoft)', unit: '%', better: 'higher' },
    hallucination_rate: { name: 'Hallucination Rate (HR)', unit: '%', better: 'lower' },
    hallucination_rate_soft: { name: 'Soft Hallucination Rate (HRsoft)', unit: '%', better: 'lower' },
    avg_diff: { name: 'Avg Differences Detected', unit: 'count' },
    no_diffs: { name: 'No Differences Predicted', unit: '%', better: 'lower' },
  },
  aliases: {
    'Gemini-1.0-Pro-Vision': 'gemini-1-0-pro-vision',
    'Gemini-1.5-Pro-001': 'gemini-1-5-pro-may-2024',
    'GPT-4-0613': 'gpt-4-jun-2023',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'GPT-4-Turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Edit Inspectors Questions/i,
      /Table 3:\s*Combined performance on Edit Inspectors questions/i,
      3000,
    );

    const acc = extractRowTokens(sec, /Accuracy\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const cc = extractRowTokens(sec, /Contextual\s*\n\s*((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const tp = extractRowTokens(sec, /Technical\s*\n\s*((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const art = extractRowTokens(sec, /Artifacts\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const dca = extractRowTokens(sec, /Difference\s*\n\s*((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const md = extractRowTokens(sec, /Main\s*\n\s*((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const mp = extractRowTokens(sec, /\n\s*MP\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const mps = extractRowTokens(sec, /\n\s*MPsoft\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const hr = extractRowTokens(sec, /\n\s*HR\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const hrs = extractRowTokens(sec, /\n\s*HRsoft\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);
    const avgd = extractRowTokens(sec, /Avg\.\s*Diff\s+((?:(?:\d+(?:\.\d+)?|-)\s+){8}(?:\d+(?:\.\d+)?|-))/);
    const nod = extractRowTokens(sec, /No Diffs\s+((?:(?:\d+(?:\.\d+)?%|-)\s+){8}(?:\d+(?:\.\d+)?%|-))/);

    return BASE_MODELS.map((model, i) => {
      const q = [acc[i], cc[i], tp[i], art[i], dca[i]];
      if (q.some((v) => v === undefined)) {
        throw new Error(`editinspector: missing Edit Inspector question score for ${model}`);
      }
      const metrics: Record<string, number> = {
        edit_accuracy: acc[i]!,
        contextual_consistency: cc[i]!,
        technical_precision: tp[i]!,
        artifacts: art[i]!,
        diff_caption_acc: dca[i]!,
      };
      if (md[i] !== undefined) metrics.main_diff = md[i]!;
      if (mp[i] !== undefined) metrics.model_precision = mp[i]!;
      if (mps[i] !== undefined) metrics.model_precision_soft = mps[i]!;
      if (hr[i] !== undefined) metrics.hallucination_rate = hr[i]!;
      if (hrs[i] !== undefined) metrics.hallucination_rate_soft = hrs[i]!;
      if (avgd[i] !== undefined) metrics.avg_diff = avgd[i]!;
      if (nod[i] !== undefined) metrics.no_diffs = nod[i]!;

      return {
        model,
        score: round((acc[i]! + cc[i]! + tp[i]! + art[i]! + dca[i]!) / 5, 2),
        metrics,
      };
    });
  },
} satisfies Leaderboard;
