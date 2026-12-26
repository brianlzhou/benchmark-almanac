// MediEval evaluates medical statement verification across factual accuracy and patient-record consistency.
// Table 1 reports supervised fine-tuning (SFT) results for 10 open-source LLMs and 3 biomedical LLMs,
// plus DPO and CoRFu preference-tuning variants of Llama-3.1-8B-Instruct and Qwen3-8B.
// Table 3 reports zero-shot results for proprietary GPT-5 and GPT-4o.
// Macro F1 across the four quadrants is the headline score, with quadrant F1 scores in parts
// and Accuracy, Precision, Recall, Hallucinated Support Rate (HSR), and Truth Inversion Rate (TIR) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.734.pdf';

const board: Leaderboard = {
  benchmark: 'medieval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.734/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.734/.',
  // Keep the paper’s fine-tuned variants separate unless the table has a reviewed backbone alias.
  aliasesOnly: true,
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Qwen3-4B': 'qwen3-4b',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-32B': 'qwen3-32b',
    'GPT-5': 'gpt-5',
  },
  parts: {
    f1_q1: { name: 'Q1 True-Supported F1', unit: '%', better: 'higher' },
    f1_q2: { name: 'Q2 True-Unsupported F1', unit: '%', better: 'higher' },
    f1_q3: { name: 'Q3 False-Supported F1', unit: '%', better: 'higher' },
    f1_q4: { name: 'Q4 False-Unsupported F1', unit: '%', better: 'higher' },
  },
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    precision: { name: 'Macro Precision', unit: '%', better: 'higher' },
    recall: { name: 'Macro Recall', unit: '%', better: 'higher' },
    hsr: { name: 'Hallucinated Support Rate (HSR)', unit: '%', better: 'lower' },
    tir: { name: 'Truth Inversion Rate (TIR)', unit: '%', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t1 = pdf.split('Table 1: MediEval benchmarking results')[1]?.split('\n\n\n')[0];
    const t3 = pdf.split('Table 3: MediEval benchmarking results of Proprietary GPT Models')[1]?.split('Human Evaluation')[0];
    if (!t1?.includes('Llama-3.1-8B-Instruct') || !t1.includes('Curriculum') || !t3?.includes('GPT-5')) {
      throw new Error('Missing Table 1 or Table 3 in MediEval paper');
    }

    const rows: LeaderboardRow[] = [];
    const numTail = /((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/;
    const pushRow = (model: string, setting: string, nums: number[]) => {
      const [accuracy, precision, recall, f1, f1_q1, f1_q2, f1_q3, f1_q4, hsr, tir] = nums;
      rows.push({
        model,
        setting,
        score: f1,
        metrics: { f1_q1, f1_q2, f1_q3, f1_q4, accuracy, precision, recall, hsr, tir },
      });
    };

    let groupModel: string | undefined;
    for (const line of t1.split('\n')) {
      const m = line.match(numTail);
      if (!m) continue;
      const prefix = line.slice(0, m.index!).trim();
      const nums = m[1].trim().split(/\s+/).map(Number);

      if (prefix.includes('+ DPO') || prefix.includes('+ CoRFu')) {
        if (prefix.startsWith('Llama-3.1-8B-Ins.')) groupModel = 'Llama-3.1-8B-Instruct';
        else if (prefix.startsWith('Qwen3-8B')) groupModel = 'Qwen3-8B';
        const variant = prefix.replace(/^(?:Llama-3\.1-8B-Ins\.|Qwen3-8B)\s+/, '').replace(/^\+\s*/, '').trim();
        if (!groupModel) throw new Error(`Missing base model for MediEval row: ${prefix}`);
        pushRow(groupModel, `SFT + ${variant}`, nums);
      } else {
        const model = prefix.replace(/^(?:Open-source|Domain-specific|\(with SFT\))\s+/, '').trim();
        pushRow(model, 'SFT', nums);
      }
    }

    for (const line of t3.split('\n')) {
      const m = line.match(/^\s*(GPT-5|GPT-4o)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/);
      if (!m) continue;
      pushRow(m[1], 'Zero-shot', m[2].trim().split(/\s+/).map(Number));
    }

    return checked(rows, 27);
  },
};

export default board;
