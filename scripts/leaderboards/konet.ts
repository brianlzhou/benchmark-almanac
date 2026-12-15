import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.naacl-short.56.pdf';

function normalizeModel(raw: string): string {
  // Strip trailing citation parentheses such as (Yang et al., 2024) or (OpenAI, 2024) while keeping date tags like (2024.05).
  let s = raw.replace(/\s*\([^)]*(?:19|20)\d{2}[a-z]?\)\s*$/i, '').trim();
  if (/^gemini-1\.5-pro\(2024\.05\)$/i.test(s)) return 'gemini-1.5-pro-may-2024';
  if (/^HyperCLOVA-X\(2024\.09\)$/i.test(s)) return 'HyperCLOVA-X (2024.09)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'konet',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.15422',
  feed: FEED,
  terms: 'Table 3 from the KoNET NAACL 2025 paper (2025.naacl-short.56, ACL Anthology, CC BY 4.0).',
  headline: 'Overall KoNET accuracy (%) with CoT prompting and off-the-shelf OCR from Table 3 (using the native multimodal evaluation for closed-source MLLMs, with their text-only OCR accuracy in stats), and per-exam KoEGED, KoMGED, KoHGED, and KoCSAT accuracies in parts.',
  aliases: {
    'gemini-1.5-pro-may-2024': 'gemini-1-5-pro-may-2024',
    'Phi-3.5-mini-instruct': 'phi-3-5-mini',
    'gemma-2-27b-it': 'gemma-2-27b',
    'Yi-1.5-34B-Chat': 'yi-1-5-34b',
    'llava-1.5-7b-hf': 'llava-v1-5-7b',
    'llava-1.5-13b-hf': 'llava-v1-5-13b',
    'llama3-llava-next-8b-hf': 'llama3-llava-next-8b',
    'llava-v1.6-vicuna-7b-hf': 'llava-v1-6-vicuna-7b',
    'llava-v1.6-vicuna-13b-hf': 'llava-v1-6-vicuna-13b',
    'llava-v1.6-34b-hf': 'llava-v1-6-34b',
    'llava-next-72b-hf': 'llava-next-72b',
  },
  parts: {
    koeg: { name: 'KoEGED (Elementary)', group: 'Exam', unit: '%' },
    komg: { name: 'KoMGED (Middle)', group: 'Exam', unit: '%' },
    kohg: { name: 'KoHGED (High)', group: 'Exam', unit: '%' },
    kocsat: { name: 'KoCSAT (University)', group: 'Exam', unit: '%' },
  },
  stats: {
    textOnlyOcr: { name: 'Text-Only + OCR Overall Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Previous Benchmarks\s+Proposed KoNET Benchmarks/,
      /Table 3:\s*Results on various conventional benchmarks and KoNET/i,
      10000,
    );

    type Section = 'open-llm' | 'open-vlm' | 'closed-llm' | 'closed-mllm' | '';
    let section: Section = '';
    const closedTextOnly = new Map<string, number>();
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (/^Open Source LLM$/i.test(trimmed)) { section = 'open-llm'; continue; }
      if (/^Open Source VLM$/i.test(trimmed)) { section = 'open-vlm'; continue; }
      if (/^Closed Source LLM$/i.test(trimmed)) { section = 'closed-llm'; continue; }
      if (/^Closed Source MLLM$/i.test(trimmed)) { section = 'closed-mllm'; continue; }
      if (!section) continue;

      const m = line.match(
        /^\s*(.+?)\s+(?:N\/A|\d+(?:\.\d+)?)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const modelName = normalizeModel(m[1]);
      if (!modelName || isRefRow(modelName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 9) continue;
      const [koeg, komg, kohg, kocsat, konet] = nums.slice(4, 9);

      if (section === 'closed-llm') {
        closedTextOnly.set(modelName, konet);
        continue;
      }

      const metrics: Record<string, number> = { koeg, komg, kohg, kocsat };
      if (section === 'closed-mllm') {
        const txtScore = closedTextOnly.get(modelName);
        if (txtScore !== undefined) metrics.textOnlyOcr = txtScore;
      }

      rows.push({
        model: guardSnapshot(modelName),
        score: konet,
        metrics,
      });
    }
    if (rows.length !== 42) throw new Error(`konet: expected 42 distinct model rows from Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
