// MMLongBench (Wang et al., NeurIPS 2025): Figure 23 reports overall average scores (%) across
// all five long-context multimodal tasks (VRAG, ICL, NIAH, Summ, DocVQA) at 8K, 16K, 32K, 64K,
// and 128K context lengths for all 46 evaluated models. Headline score is Avg. at 128K (45 models;
// Claude-3.7-Sonnet is N/A beyond 16K), keeping 8K-64K averages and 128K task scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/9c8712a9e6d34d60edb8c4c980d4a0f2-Paper-Datasets_and_Benchmarks_Track.pdf';

const parseCell = (s: string): number | undefined => (/^\d+\.\d+$/.test(s) ? Number(s) : undefined);

const board: Leaderboard = {
  benchmark: 'mmlongbench',
  static: 'paper',
  url: URL,
  feed: `${URL} (Figure 23 all-model Avg. at 128K)`,
  terms: 'NeurIPS Proceedings hosts the open-access MMLongBench paper. The almanac credits and links the authors.',
  headline: 'Overall average score (%) at 128K context across five multimodal long-context tasks from Figure 23 of the MMLongBench paper.',
  aliases: {
    'GPT-4o': 'gpt-4o-nov-2024',
    'Gemini-2.0-Flash': 'gemini-2-0-flash-feb-2025',
    'Gemini-2.0-Flash-T': 'gemini-2-0-flash-thinking-jan-2025',
    'Gemini-2.5-Flash': 'gemini-2-5-flash-apr-2025',
    'Gemini-2.5-Pro': 'gemini-2-5-pro-mar-2025',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Gemma3-4B': 'gemma-3-4b',
    'Gemma3-12B': 'gemma-3-12b',
    'Gemma3-27B': 'gemma-3-27b',
    'Phi-4-Multimodal': 'phi-4-multimodal',
    'Pixtral-12B': 'pixtral-12b',
  },
  parts: {
    avg8k: { name: '8K average', group: 'Context length' },
    avg16k: { name: '16K average', group: 'Context length' },
    avg32k: { name: '32K average', group: 'Context length' },
    avg64k: { name: '64K average', group: 'Context length' },
    vrag128k: { name: 'VRAG (128K)', group: 'Task at 128K' },
    icl128k: { name: 'ICL (128K)', group: 'Task at 128K' },
    niah128k: { name: 'NIAH (128K)', group: 'Task at 128K' },
    summ128k: { name: 'Summarization (128K)', group: 'Task at 128K' },
    docvqa128k: { name: 'DocVQA (128K)', group: 'Task at 128K' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const figEnd = raw.indexOf('Figure 23: Results of all 46 models');
    if (figEnd < 0) throw new Error('MMLongBench PDF Figure 23 missing');
    const figStart = raw.lastIndexOf('VRAG', figEnd);
    const summStart = raw.lastIndexOf('Summ', figEnd);
    if (figStart < 0 || summStart < 0 || summStart <= figStart) {
      throw new Error('MMLongBench Figure 23 task blocks missing');
    }

    const rowRe = /^\s*([A-Za-z][A-Za-z0-9._-]*)\s+((?:(?:\d+\.\d+|N\/A)\s+){14}(?:\d+\.\d+|N\/A))\s*$/;
    const topTasks = new Map<string, { vrag128k?: number; icl128k?: number; niah128k?: number }>();
    for (const line of raw.slice(figStart, summStart).split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const vals = m[2].trim().split(/\s+/).map(parseCell);
      if (vals.length !== 15) continue;
      topTasks.set(m[1], { vrag128k: vals[4], icl128k: vals[9], niah128k: vals[14] });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of raw.slice(summStart, figEnd).split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const vals = m[2].trim().split(/\s+/).map(parseCell);
      if (vals.length !== 15) continue;
      const avg128k = vals[14];
      if (avg128k === undefined) continue;
      const model = m[1];
      const top = topTasks.get(model);
      const metrics: Record<string, number> = {};
      if (vals[10] !== undefined) metrics.avg8k = vals[10];
      if (vals[11] !== undefined) metrics.avg16k = vals[11];
      if (vals[12] !== undefined) metrics.avg32k = vals[12];
      if (vals[13] !== undefined) metrics.avg64k = vals[13];
      if (top?.vrag128k !== undefined) metrics.vrag128k = top.vrag128k;
      if (top?.icl128k !== undefined) metrics.icl128k = top.icl128k;
      if (top?.niah128k !== undefined) metrics.niah128k = top.niah128k;
      if (vals[4] !== undefined) metrics.summ128k = vals[4];
      if (vals[9] !== undefined) metrics.docvqa128k = vals[9];
      rows.push({
        model,
        score: avg128k,
        setting: '128K context',
        metrics,
      });
    }
    if (rows.length < 40) throw new Error(`Expected at least 40 MMLongBench Figure 23 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
