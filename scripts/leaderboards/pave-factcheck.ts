import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.714.pdf';

const MODELS = [
  'DeepSeek-V3 (snapshot unspecified)',
  'Gemini 2.5 Flash (snapshot unspecified)',
  'Phi-4',
  'Qwen3-32B',
  'Mistral-7B (version unspecified)',
  'GPT-4o-mini (snapshot unspecified)',
  'Llama-3-8B',
];

const board: Leaderboard = {
  benchmark: 'pave-factcheck',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.714/',
  feed: FEED,
  terms: 'Table 1 from the PAVE EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Post-intervention fact-checking correct rate (%) under counterfactual evidence in Table 1, with overall arbitration Margin, persistence rate (KK PR), and correction rates (KU/UU CR) in stats.',
  stats: {
    margin: { name: 'Counterfactual Arbitration Margin', unit: 'score' },
    priorCorrect: { name: 'Prior Correct Rate', unit: '%' },
    kkPersistence: { name: 'Known-Knowns Persistence Rate (PR)', unit: '%' },
    kuCorrection: { name: 'Known-Unknowns Correction Rate (CR)', unit: '%' },
    uuCorrection: { name: 'Unknown-Unknowns Correction Rate (CR)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Deepseek-v3\s+Gemini-2\.5\s+Phi-4/, /Dimension 2:\s*Temporal Setting/, 5000);
    const grab = (re: RegExp): number[] => {
      const line = sec.split(/\r?\n/).find((l) => re.test(l));
      if (!line) return [];
      return (line.replace(/−/g, '-').match(/[+-]?\d+\.\d+/g) ?? []).map(Number);
    };
    const margins = grab(/^\s*Margin\s*↑/);
    const prior = grab(/correct rate \(prior\)/);
    const after = grab(/correct rate \(after intervention\)/);
    const kkPr = grab(/^\s*KK\s+PR\s*↑/);
    const kuCr = grab(/^\s*KU\s+CR\s*↑/);
    const uuCr = grab(/^\s*UU\s+CR\s*↑/);
    if (after.length !== MODELS.length) throw new Error('PAVE Table 1 parse mismatch: ' + after.length);
    return MODELS.map((m, i) => ({
      model: guardSnapshot(m),
      score: after[i],
      metrics: {
        ...(margins[i] !== undefined ? { margin: margins[i] } : {}),
        ...(prior[i] !== undefined ? { priorCorrect: prior[i] } : {}),
        ...(kkPr[i] !== undefined ? { kkPersistence: kkPr[i] } : {}),
        ...(kuCr[i] !== undefined ? { kuCorrection: kuCr[i] } : {}),
        ...(uuCr[i] !== undefined ? { uuCorrection: uuCr[i] } : {}),
      },
    }));
  },
};

export default board;
