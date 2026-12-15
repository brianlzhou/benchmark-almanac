import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.342.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.342/';

export default {
  benchmark: 'stripcipher',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from STRIPCIPHER (ACL Anthology 2025.findings-emnlp.342, Table 4), licensed under CC BY 4.0.',
  parts: {
    prediction: { name: 'Frame Prediction', group: 'Task', unit: '%', better: 'higher' },
    comprehension: { name: 'Narrative Comprehension', group: 'Task', unit: '%', better: 'higher' },
    reordering_choice: { name: 'Reordering (Choice)', group: 'Task', unit: '%', better: 'higher' },
    reordering_gen: { name: 'Reordering (Generation)', group: 'Task', unit: '%', better: 'higher' },
  },
  headline:
    'Average accuracy (%) across Prediction, Comprehension, Reordering (Choice), and Reordering (Generation) in Table 4 of the STRIPCIPHER paper (ACL Anthology 2025.findings-emnlp.342), with generation failures scored as 0% per the paper. Undated GPT-4o, GPT-4o-mini, and Gemini 1.5 Pro checkpoints are guarded.',
  aliases: {
    'Janus-Pro-7B': 'janus-pro-7b',
    'mPlug-Owl2-8B': 'mplug-owl2-llama2-7b',
    'LLaVA-v1.6-7B': 'llava-v1-6-vicuna-7b',
    'CogVLM-17B': 'cogvlm-17b-chat',
    'LLaVA-v1.6-13B': 'llava-v1-6-vicuna-13b',
    'LLaVA-v1.6-34B': 'llava-v1-6-34b',
    'Cambrian-13B': 'cambrian-1-13b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'InternVL2.5-26B': 'internvl2-5-26b',
    'MiniCPM-o 2.6': 'minicpm-o-2-6',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Models\s+Backbone\s+#Params\s+I-Video\s+Prediction/i,
      /Table 4:\s*Comparison of model performance across various architectures/i,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(?:-|[✗✓])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\*|\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const left = cleanCell(m[1]);
      if (/^(?:Human|Models|Closed-Model|Open-Source)/i.test(left)) continue;
      const pred = Number(m[2]);
      const comp = Number(m[3]);
      const rc = Number(m[4]);
      const rg = m[5] === '*' ? 0 : Number(m[5]);
      const avg = Number(m[6]);

      // Extract model name (before citation) and #Params if present
      const sizeMatch = left.match(/\b(\d+B)\b\s*$/);
      const size = sizeMatch ? sizeMatch[1] : '';
      const nameOnly = left
        .replace(/\s*\([^)]*\d{4}[a-z]?\).*$/i, '')
        .replace(/\s+-\s*$/, '')
        .trim();

      let modelName = nameOnly;
      if (/^LLaVA-v1\.6$/i.test(nameOnly) && size) modelName = `LLaVA-v1.6-${size}`;
      else if (/^Qwen2\.5VL$/i.test(nameOnly) && size) modelName = `Qwen2.5-VL-${size}`;
      else if (/^Qwen2VL$/i.test(nameOnly) && size) modelName = `Qwen2-VL-${size}`;
      else if (/^InternVL2v5$/i.test(nameOnly) && size) modelName = `InternVL2.5-${size}`;
      else if (/^Janus-Pro$/i.test(nameOnly) && size) modelName = `Janus-Pro-${size}`;
      else if (/^mPlug-Owl2$/i.test(nameOnly) && size) modelName = `mPlug-Owl2-${size}`;
      else if (/^CogVLM$/i.test(nameOnly) && size) modelName = `CogVLM-${size}`;
      else if (/^Cambrian$/i.test(nameOnly) && size) modelName = `Cambrian-${size}`;
      else if (/^LLaVA-NeXT-Video$/i.test(nameOnly) && size) modelName = `LLaVA-NeXT-Video-${size}`;
      else if (/^Gemini1\.5-Pro$/i.test(nameOnly)) modelName = 'Gemini 1.5 Pro';

      rows.push({
        model: guardSnapshot(modelName),
        score: avg,
        metrics: {
          prediction: pred,
          comprehension: comp,
          reordering_choice: rc,
          reordering_gen: rg,
        },
      });
    }
    if (rows.length !== 16) throw new Error(`stripcipher: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
