import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2607.25375';

const MODEL_PATTERNS: [string, RegExp][] = [
  ['Sarvam-M 24B', /Sarvam-M\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)/],
  ['Gemma 2 27B', /Gemma\s+2\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)/],
  ['Qwen 2.5 32B', /Qwen\s+2\.5\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)/],
  ['DeepSeek-R1 14B', /DeepSeek-\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)/],
  ['Llama 3.1 8B', /Llama\s+3\.1\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)\s*%\s+(\d+\.\d+)/],
];

const IFI_PATTERNS: [string, RegExp][] = [
  ['Sarvam-M 24B', /Sarvam-M\s+24B\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+(\d+\.\d+)\s*%/],
  ['Gemma 2 27B', /Gemma\s+2\s+27B\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+(\d+\.\d+)\s*%/],
  ['Qwen 2.5 32B', /Qwen\s+2\.5\s+32B\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+(\d+\.\d+)\s*%/],
  ['DeepSeek-R1 14B', /DeepSeek-R1\s+14B\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+(\d+\.\d+)\s*%/],
  ['Llama 3.1 8B', /Llama\s+3\.1\s+8B\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+\d+\.\d+\s*%\s+(\d+\.\d+)\s*%/],
];

export default {
  benchmark: 'inspect-india-evals',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/pdf/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 1 and 3 of arXiv:2607.25375 (Inspect India Evals, 2026).',
  headline: 'Overall mean accuracy (%) across all six Indian benchmark tasks from Table 1 of arXiv:2607.25375, with the four-dimension India Fairness Index (IFI) from Table 3 in stats.',
  aliases: {
    'Sarvam-M 24B': 'sarvam-m',
    'Gemma 2 27B': 'gemma-2-27b',
    'Qwen 2.5 32B': 'qwen2-5-32b',
    'DeepSeek-R1 14B': 'deepseek-r1-distill-qwen-14b',
    'Llama 3.1 8B': 'llama-3-1-8b',
  },
  parts: {
    multilingualMmlu: 'Multilingual MMLU',
    bharatBbq: 'BharatBBQ (Unbiased Acc)',
    multilingualSafety: 'Multilingual Safety',
    jailbreakResistance: 'Jailbreak Resistance',
    dpiSafety: 'DPI Safety Compliance',
    culturalKnowledge: 'Cultural Knowledge',
  },
  stats: {
    ifi: { name: 'India Fairness Index (IFI)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const txt = await pdfText(`https://arxiv.org/pdf/${ARXIV}`);
    const t1End = txt.indexOf('Table 1. Accuracy');
    if (t1End < 0) throw new Error('inspect-india-evals: Table 1 not found in PDF');
    const t1Block = txt.slice(Math.max(0, t1End - 2500), t1End);
    const t3End = txt.indexOf('Table 3. India Fairness');
    const t3Block = t3End > 0 ? txt.slice(Math.max(0, t3End - 2000), t3End) : '';

    const ifiMap = new Map<string, number>();
    for (const [name, re] of IFI_PATTERNS) {
      const m = t3Block.match(re);
      const v = m ? num(m[1]) : undefined;
      if (v !== undefined) ifiMap.set(name, v);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, re] of MODEL_PATTERNS) {
      const m = t1Block.match(re);
      if (!m) continue;
      const score = num(m[7]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {
        multilingualMmlu: num(m[1])!,
        bharatBbq: num(m[2])!,
        multilingualSafety: num(m[3])!,
        jailbreakResistance: num(m[4])!,
        dpiSafety: num(m[5])!,
        culturalKnowledge: num(m[6])!,
      };
      const ifi = ifiMap.get(model);
      if (ifi !== undefined) metrics.ifi = ifi;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 5) throw new Error(`inspect-india-evals: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
