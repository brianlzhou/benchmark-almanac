// ScaleBench tests multimodal LLMs on reading values from photos of measuring scales and instruments.
// Table 3 reports Precision, Recall, F1, and Accuracy averaged over three runs for nine open-source and two closed-source MLLMs.
// Table 12 reports four additional open-source MLLMs under zero-shot and LoRA settings.
// Footnotes 4 and 5 identify Gemini-2.5-pro as gemini-2.5-pro-preview-05-06 and GPT-5 as gpt-5-2025-08-07.
// Random Choose and Human baselines in Table 3 are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1887.pdf';

const board: Leaderboard = {
  benchmark: 'scalebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1887/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1887/.',
  aliases: {
    'gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'gpt-5-2025-08-07': 'gpt-5',
    'Llama-3.2-11B-Vision': 'llama-3-2-11b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Pixtral-12B': 'pixtral-12b',
    'DeepSeek-VL-7B': 'deepseek-vl-7b-chat',
  },
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t3 = pdf.split('Table 3: Model performance (%) on ScaleBench')[1]?.split('Other Methods')[0];
    const t12 = pdf.split('Table 12: Additional model performance on ScaleBench')[1]?.split('Table 13:')[0];
    if (!t3?.includes('Open-source MLLMs') || !t3.includes('Closed-source MLLMs') || !t12?.includes('Pixtral-12B')) {
      throw new Error('Missing Table 3 or Table 12 in ScaleBench paper');
    }

    const rows: LeaderboardRow[] = [];
    const parseOpenBlock = (block: string, trials?: number) => {
      for (const line of block.split('\n')) {
        const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+-\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+LoRA\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
        if (!m) continue;
        const model = m[1];
        rows.push({
          model,
          setting: 'Zero-shot',
          ...(trials ? { trials } : {}),
          score: Number(m[5]),
          metrics: { precision: Number(m[2]), recall: Number(m[3]), f1: Number(m[4]) },
        });
        rows.push({
          model,
          setting: 'LoRA',
          ...(trials ? { trials } : {}),
          score: Number(m[9]),
          metrics: { precision: Number(m[6]), recall: Number(m[7]), f1: Number(m[8]) },
        });
      }
    };

    parseOpenBlock(t3, 3);
    parseOpenBlock(t12);

    const closedBlock = t3.split('Closed-source MLLMs')[1] ?? '';
    const closedLines = closedBlock.split('\n');
    const shotRe = /^\s*([01])-shot\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+([23])-shot\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    const closedModels: [string, string][] = [
      ['Gemini-2.5-pro', 'gemini-2.5-pro-preview-05-06'],
      ['GPT-5', 'gpt-5-2025-08-07'],
    ];
    for (const [label, canonical] of closedModels) {
      const idx = closedLines.findIndex((l) => l.trim() === label);
      if (idx < 1 || idx + 1 >= closedLines.length) throw new Error(`Missing closed-source block for ${label}`);
      for (const adj of [closedLines[idx - 1], closedLines[idx + 1]]) {
        const m = adj.match(shotRe);
        if (!m) throw new Error(`Failed parsing shots for ${label}: ${adj}`);
        rows.push({
          model: canonical,
          setting: `${m[1]}-shot`,
          trials: 3,
          score: Number(m[5]),
          metrics: { precision: Number(m[2]), recall: Number(m[3]), f1: Number(m[4]) },
        });
        rows.push({
          model: canonical,
          setting: `${m[6]}-shot`,
          trials: 3,
          score: Number(m[10]),
          metrics: { precision: Number(m[7]), recall: Number(m[8]), f1: Number(m[9]) },
        });
      }
    }

    return checked(rows, 34);
  },
};

export default board;
