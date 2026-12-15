import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.191.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.22946';

const MODEL_LINE_RE =
  /^\s*((?:Cambrian|InstructBLIP|DeepSeek-VL|LLaVA-1\.5|Molmo|Qwen2-VL|VILA1\.5)-[A-Za-z0-9.\-]+)\s+(.*)$/;

function extractTriplets(blockLines: string[]): { mid: number; low: number; high: number }[] {
  // Collect all decimal numbers with their horizontal column positions
  const toks: { col: number; val: number }[] = [];
  for (const line of blockLines) {
    // Strip leading model name if present, preserving exact column offsets
    const m = line.match(MODEL_LINE_RE);
    const startCol = m ? line.indexOf(m[1]) + m[1].length : 0;
    const rest = line.slice(startCol);
    for (const nm of rest.matchAll(/\b(\d{1,2}\.\d)\b/g)) {
      if (nm.index !== undefined) {
        toks.push({ col: startCol + nm.index, val: Number(nm[1]) });
      }
    }
  }
  if (toks.length !== 30) {
    throw new Error(`negvqa: expected 30 numeric tokens (10 cells x 3), got ${toks.length}`);
  }
  // Sort left-to-right by column offset; every 3 adjacent tokens form one cell (mid, low, high)
  toks.sort((a, b) => a.col - b.col);
  const cells: { mid: number; low: number; high: number }[] = [];
  for (let i = 0; i < 30; i += 3) {
    const vals = [toks[i].val, toks[i + 1].val, toks[i + 2].val].sort((a, b) => a - b);
    const [low, mid, high] = vals;
    if (Math.abs((low + high) / 2 - mid) > 0.2) {
      throw new Error(`negvqa: triplet symmetry check failed for [${vals.join(', ')}]`);
    }
    cells.push({ mid, low, high });
  }
  return cells;
}

export default {
  benchmark: 'negvqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from NegVQA (ACL Anthology 2025.findings-acl.191, Table 1), licensed under CC BY 4.0.',
  headline:
    'Average accuracy (%) with 95% binomial confidence intervals on Negated Questions (NegVQA) from Table 1 across 20 VLMs from 7 families, with NegVQA category accuracies in parts and Original Non-negated accuracies in stats.',
  aliases: {
    'Cambrian-8B': 'cambrian-1-8b',
    'Cambrian-13B': 'cambrian-1-13b',
    'Cambrian-34B': 'cambrian-1-34b',
    'InstructBLIP-7B': 'instructblip-vicuna-7b',
    'InstructBLIP-13B': 'instructblip-vicuna-13b',
    'DeepSeek-VL-1.3B': 'deepseek-vl-1-3b-chat',
    'DeepSeek-VL-7B': 'deepseek-vl-7b-chat',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'Molmo-1B': 'molmoe-1b',
    'Molmo-7B-O': 'molmo-7b-o',
    'Molmo-7B-D': 'molmo-7b-d',
    'Molmo-72B': 'molmo-72b',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'VILA1.5-3B': 'vila1-5-3b',
    'VILA1.5-8B': 'llama-3-vila1-5-8b',
    'VILA1.5-13B': 'vila1-5-13b',
    'VILA1.5-40B': 'vila1-5-40b',
  },
  parts: {
    general: 'General',
    reasoning: 'Reasoning',
    ocr: 'OCR',
    docChart: 'Doc and Chart',
  },
  stats: {
    originalAvg: {
      name: 'Original Non-Negated Average',
      unit: '%',
      better: 'higher',
      note: 'Average accuracy on the original non-negated VQA questions paired with NegVQA (Table 1).',
    },
    originalGeneral: {
      name: 'Original General',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on original non-negated General questions (Table 1).',
    },
    originalReasoning: {
      name: 'Original Reasoning',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on original non-negated Reasoning questions (Table 1).',
    },
    originalOcr: {
      name: 'Original OCR',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on original non-negated OCR questions (Table 1).',
    },
    originalDocChart: {
      name: 'Original Doc and Chart',
      unit: '%',
      better: 'higher',
      note: 'Accuracy on original non-negated Doc and Chart questions (Table 1).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Original\s+Non-negated\s+Questions\s+Negated\s+Questions\s*\(NegVQA\)/i,
      /Table 1:\s*Performance of 20 vision language models/i,
      20000,
    );

    const blocks: { model: string; lines: string[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(MODEL_LINE_RE);
      if (m) {
        blocks.push({ model: guardSnapshot(m[1]), lines: [line] });
      } else if (blocks.length > 0 && line.trim()) {
        blocks[blocks.length - 1].lines.push(line);
      }
    }

    if (blocks.length !== 20) {
      throw new Error(`negvqa: expected 20 model blocks in Table 1, got ${blocks.length}`);
    }

    return blocks.map((b) => {
      const cells = extractTriplets(b.lines);
      // 0..4: Original (General, Reason, OCR, Doc&Cht, Average)
      // 5..9: NegVQA   (General, Reason, OCR, Doc&Cht, Average)
      return {
        model: b.model,
        score: cells[9].mid,
        low: cells[9].low,
        high: cells[9].high,
        metrics: {
          general: cells[5].mid,
          reasoning: cells[6].mid,
          ocr: cells[7].mid,
          docChart: cells[8].mid,
          originalGeneral: cells[0].mid,
          originalReasoning: cells[1].mid,
          originalOcr: cells[2].mid,
          originalDocChart: cells[3].mid,
          originalAvg: cells[4].mid,
        },
      };
    });
  },
} satisfies Leaderboard;
