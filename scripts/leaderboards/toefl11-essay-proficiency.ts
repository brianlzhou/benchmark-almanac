// Harada et al., CoNLL 2026, p. 774, Table 3, TOEFL11 block, all four rubric conditions per model.
// Pages 775–776 give the original train/test split and the full Qwen name. Appendix C states the reasoning effort and output limit.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://aclanthology.org/2026.conll-main.47.pdf";

const board: Leaderboard = {
  benchmark: "toefl11-essay-proficiency",
  url: feed,
  feed,
  host: "Harada et al.",
  static: 'paper',
  terms: "The ACL Anthology publishes the authors’ evaluation table. No licensed essays or reference ratings are retrieved.",
  headline: "Quadratic weighted kappa on the original TOEFL11 test split. Each model scores essays zero-shot using one of four rubrics. The output limit is 8,192 tokens.",
  stats: {
    accuracy: { name: "Accuracy", unit: "%", better: "higher" },
    spearman: { name: "Spearman correlation", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pdf = await pdfText(feed);
    const block = pdf.match(/Dataset\s+LLM\s+Rubric written by\s+QWK\s+Accuracy\s+Spearman([\s\S]*?)Table 3: Zero-shot evaluation results/)?.[1];
    if (!block || !pdf.includes('Qwen3-Next-80B-A3B-Instruct') || !pdf.includes('we set reasoning effort to low')) {
      throw Error('Unrecognized TOEFL11 scoring protocol');
    }
    // The vertically centered TOEFL11 label is on the sixth row of this 12-row block.
    const table = block.trim().split('\n').slice(-12);
    if (!/^\s*TOEFL11\s+GPT-5 mini/.test(table[5])) throw Error('Missing TOEFL11 block');
    const rubrics: Record<string,string> = {
      Human: 'Human-authored rubric',
      AutoCalibrate: 'AutoCalibrate from the human rubric',
      Ours: 'Reflect-and-Revise from the human rubric',
      'Ours from simplest': 'Reflect-and-Revise from the minimal rubric',
    };
    const rows = table.map(line => {
      const match = line.trim().match(/^(?:TOEFL11\s+)?(Gemini 3 Flash|GPT-5 mini|Qwen3-80B-A3B)\s+(Human|AutoCalibrate|Ours|Ours from simplest)\s+([01]\.\d+)\s+([01]\.\d+)\s+([01]\.\d+)$/);
      if (!match) throw Error('Unexpected TOEFL11 row');
      const [,label,rubric,kappa,acc,rho] = match;
      const qwen = label === 'Qwen3-80B-A3B';
      const model = qwen ? 'Qwen3-Next-80B-A3B-Instruct' : label;
      return { model, setting: rubrics[rubric] + (qwen ? '' : ', low reasoning effort'),
        score: Number(kappa), metrics: { accuracy: Number((Number(acc) * 100).toFixed(3)), spearman: Number(rho) } };
    });
    return checkedRows(rows, 12, 'TOEFL11');
  },
};
export default board;
