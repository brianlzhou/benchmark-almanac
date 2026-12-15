// DRPBench evaluates LLMs on fine-grained data race prediction in concurrent C programs. Table 1 reports
// true positives, false positives, false negatives, recall (%), precision (%), and F1 (%) on DRPBench-Lite
// across standard prompting, thinking mode, and OpenHands agent runs. Static analysis tools are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/guo26z/guo26z.pdf';

const modelMap: Record<string, { model: string; setting?: string; harness?: string }> = {
  'GEMINI-3-THINKING': { model: 'Gemini 3', setting: 'Thinking' },
  'GEMINI-3-AGENTIC': { model: 'Gemini 3', harness: 'OpenHands' },
  'GEMINI-3': { model: 'Gemini 3', setting: 'Standard' },
  'DEEPSEEK-V3.2-THINKING': { model: 'DeepSeek-V3.2', setting: 'Thinking' },
  'DEEPSEEK-V3.2-AGENTIC': { model: 'DeepSeek-V3.2', harness: 'OpenHands' },
  'DEEPSEEK-V3.2': { model: 'DeepSeek-V3.2', setting: 'Standard' },
  'CLAUDE-SONNET-4.5-THINKING': { model: 'Claude Sonnet 4.5', setting: 'Thinking' },
  'CLAUDE-SONNET-4.5-AGENTIC': { model: 'Claude Sonnet 4.5', harness: 'OpenHands' },
  'CLAUDE-SONNET-4.5': { model: 'Claude Sonnet 4.5', setting: 'Standard' },
  'QWEN3-32B-THINKING': { model: 'Qwen3-32B', setting: 'Thinking' },
  'QWEN3-32B': { model: 'Qwen3-32B', setting: 'Standard' },
  'LLAMA3-70B-THINKING': { model: 'Llama 3 70B', setting: 'Thinking' },
  'LLAMA3-70B': { model: 'Llama 3 70B', setting: 'Standard' },
  'QWEN2.5-32B-THINKING': { model: 'Qwen2.5-32B', setting: 'Thinking' },
  'QWEN2.5-32B': { model: 'Qwen2.5-32B', setting: 'Standard' },
};

const board: Leaderboard = {
  benchmark: 'drpbench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/guo26z.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v306/guo26z.html.',
  reference: ['OpenHands'],
  stats: {
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    tp: { name: 'True positives', unit: 'count', better: 'higher' },
    fp: { name: 'False positives', unit: 'count', better: 'lower' },
    fn: { name: 'False negatives', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1. Evaluation results of state-of-the-art')[1]?.split('Table 2. The comparison')[0];
    if (!section?.includes('TP') || !section.includes('F1')) {
      throw new Error('Missing DRPBench Table 1');
    }
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Z][A-Z0-9.\s-]+?)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const norm = m[1].replace(/\s+/g, '').toUpperCase();
      const mapped = modelMap[norm];
      if (!mapped) continue;
      const [tp, fp, fn, recall, precision, score] = m.slice(2).map(Number);
      rows.push({
        model: mapped.model,
        setting: mapped.setting,
        harness: mapped.harness,
        score,
        metrics: { recall, precision, tp, fp, fn },
      });
    }
    return checked(rows, 15);
  },
};

export default board;
