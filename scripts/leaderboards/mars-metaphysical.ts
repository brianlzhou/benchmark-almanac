import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.79.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.02106';

export default {
  benchmark: 'mars-metaphysical',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MARS (ACL Anthology 2025.acl-long.79, Table 2), licensed under CC BY 4.0.',
  parts: {
    eventAcc: { name: 'Event Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    inferenceAcc: { name: 'Inference Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    transitionAcc: { name: 'Transition Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    eventF1: { name: 'Event Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
    inferenceF1: { name: 'Inference Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
    transitionF1: { name: 'Transition Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean zero-shot accuracy (%) across the Event, Inference, and Transition tasks in Table 2 of the MARS paper (ACL 2025), excluding fine-tuned, few-shot, CoT, and agent-augmented ablations as well as Random and Majority baselines. Open LLMs are kept unaliased because Appendix C reports the higher-scoring Base or Instruct checkpoint without specifying which won. Higher is better.',
  aliases: {
    'DeBERTa-v3-base': 'deberta-v3-base',
    'DeBERTa-v3-large': 'deberta-v3-large',
    'GPT2-XL': 'gpt-2-1-5b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Methods\s+Backbone\s*\n\s*Acc\s+AUC\s+Ma-F1/i, /Table 2:\s*Evaluation results/i, 6000);
    const rows: LeaderboardRow[] = [];
    let section: 'none' | 'ptlm-zs' | 'ptlm-ft' | 'llm-zs' | 'llm-ft' | 'llm-api' = 'none';
    let lastMain = '';
    for (const rawLine of sec.split(/\r?\n/)) {
      const line = rawLine.trimEnd();
      if (!line.trim()) continue;
      if (/^\s*PTLM\b/.test(line)) {
        lastMain = 'PTLM';
      } else if (/^\s*LLM\b/.test(line)) {
        lastMain = 'LLM';
      }
      if (/\(Zero-shot\)/i.test(line)) {
        section = lastMain === 'PTLM' ? 'ptlm-zs' : 'llm-zs';
      } else if (/\(Fine-tuned\)/i.test(line)) {
        section = lastMain === 'PTLM' ? 'ptlm-ft' : 'llm-ft';
      } else if (/\(API\)/i.test(line)) {
        section = 'llm-api';
      }
      // DeBERTa-Base/Large appear before the "(Zero-shot)" label line in PTLM block; detect by line content too.
      if (section === 'none' && /DeBERTa-Base\s+214M/i.test(line)) section = 'ptlm-zs';
      if (section === 'ptlm-zs' && /DeBERTa-Base\s+214M/i.test(line) && rows.some((r) => r.model === 'DeBERTa-v3-base')) {
        section = 'ptlm-ft';
      }
      if (section === 'ptlm-ft' && /Meta-LLaMa-2-7B/i.test(line)) section = 'llm-zs';
      if (section === 'llm-zs' && /Meta-LLaMa-2-7B/i.test(line) && rows.some((r) => /Llama-2-7B/i.test(r.model))) {
        section = 'llm-ft';
      }
      if (section === 'llm-ft' && /\bGPT4\b/i.test(line)) section = 'llm-api';

      if (section === 'ptlm-ft' || section === 'llm-ft' || section === 'none') continue;

      const m = line.match(
        /^\s*(?:(?:PTLM|LLM|\(Zero-shot\)|\(Fine-tuned\)|\(API\))\s+)?(.+?)\s+(\d+\.\d+)\s+(\d+\.\d+|-)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|-)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|-)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawLabel = m[1].replace(/\s+/g, ' ').trim();
      if (/^(?:Random|Majority|\+RAG|\+Multi-Agent|\+Self-reflection)/i.test(rawLabel)) continue;
      if (/\((?:5-shots|COT|SC-COT)\)/i.test(rawLabel)) continue;

      const eventAcc = Number(m[2]);
      const eventF1 = Number(m[4]);
      const inferenceAcc = Number(m[5]);
      const inferenceF1 = Number(m[7]);
      const transitionAcc = Number(m[8]);
      const transitionF1 = Number(m[10]);

      let model: string;
      if (/^DeBERTa-Base\s+214M$/i.test(rawLabel)) {
        model = 'DeBERTa-v3-base';
      } else if (/^DeBERTa-Large\s+435M$/i.test(rawLabel)) {
        model = 'DeBERTa-v3-large';
      } else if (/^GPT2-XL\s+1\.5B$/i.test(rawLabel)) {
        model = 'GPT2-XL';
      } else if (/^GPT4$/i.test(rawLabel)) {
        model = guardSnapshot('GPT-4');
      } else if (/^GPT-4o-mini$/i.test(rawLabel)) {
        model = guardSnapshot('GPT-4o-mini');
      } else if (section === 'llm-zs') {
        // Appendix C selects whichever of Base or Instruct scored higher without reporting which was chosen.
        const norm = rawLabel.replace(/^Meta-LLaMa-/i, 'Llama-');
        model = `${norm} Base-or-Instruct`;
      } else {
        model = guardSnapshot(rawLabel);
      }

      rows.push({
        model,
        score: round((eventAcc + inferenceAcc + transitionAcc) / 3, 2),
        metrics: { eventAcc, inferenceAcc, transitionAcc, eventF1, inferenceF1, transitionF1 },
      });
    }
    if (rows.length !== 20) throw new Error(`mars-metaphysical: expected 20 zero-shot rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
