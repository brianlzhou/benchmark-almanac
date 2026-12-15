import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.304.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.11597';

export default {
  benchmark: 'mti-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MTI-Bench (ACL 2024, Tables 5 and 8), licensed under CC BY 4.0.',
  parts: {
    multi_step: { name: 'Multi-Step (Multi-Task)', group: 'Subsets', unit: '%', better: 'higher' },
    multi_part: { name: 'Multi-Part (Multi-Task)', group: 'Subsets', unit: '%', better: 'higher' },
    single_task_avg: { name: 'Single-Task Inference Avg', group: 'Inference Method', unit: '%', better: 'higher' },
    batch_prompting_avg: { name: 'Batch Prompting Avg', group: 'Inference Method', unit: '%', better: 'higher' },
  },
  stats: {
    freeform_rouge_l: {
      name: 'Free-Form Generation ROUGE-L',
      unit: 'score',
      better: 'higher',
      note: 'Final multi-task ROUGE-L score on the Free-Form Generation ablation subset in Table 8.',
    },
  },
  headline:
    'Multi-Task Inference average final accuracy (%) across the Multi-Step and Multi-Part subsets of MTI-Bench in Table 5 of the ACL 2024 paper, with per-subset accuracies, Single-Task and Batch Prompting baselines, and Table 8 Free-Form ROUGE-L in parts and stats. Higher is better. Section 4 specifies the 0613 snapshots for GPT-4 and GPT-3.5-Turbo. Vicuna checkpoints without a version number are kept unlinked.',
  aliases: {
    'Llama-2-Chat-7B': 'llama-2-chat-7b',
    'Llama-2-Chat-13B': 'llama-2-chat-13b',
    'Llama-2-Chat-70B': 'llama-2-chat-70b',
    'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'gpt-4-0613': 'gpt-4-jun-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec5 = sliceBetween(text, /S\s*INGLE\s*-TASK\s+BATCH\s+P\s*ROMPTING\s+M\s*ULTI\s*-TASK/i, /Table 5:/i, 3000);
    const parsed5 = parsePdfRows(sec5, { minNums: 9, maxNums: 9 });
    if (parsed5.length !== 11) throw new Error(`mti-bench: expected 11 rows in Table 5, got ${parsed5.length}`);

    const mapModel = (raw: string): string => {
      const compact = raw.replace(/\s+/g, '').toLowerCase();
      if (compact === 'tulu-7b') return 'Tulu-7B';
      if (compact === 'tulu-13b') return 'Tulu-13B';
      if (compact === 'tulu-30b') return 'Tulu-30B';
      if (compact === 'tulu-65b') return 'Tulu-65B';
      if (compact === 'llama-2-chat-7b') return 'Llama-2-Chat-7B';
      if (compact === 'llama-2-chat-13b') return 'Llama-2-Chat-13B';
      if (compact === 'llama-2-chat-70b') return 'Llama-2-Chat-70B';
      if (compact === 'vicuna-7b') return 'Vicuna-7B (version unspecified)';
      if (compact === 'vicuna-13b') return 'Vicuna-13B (version unspecified)';
      if (compact === 'gpt-3.5-turbo') return 'gpt-3.5-turbo-0613';
      if (compact === 'gpt-4') return 'gpt-4-0613';
      return raw;
    };

    const sec8 = sliceBetween(text, /F\s*REE\s*-F\s*ORM\s+G\s*ENERATION[\s\S]{0,500}1\s*ST\s+F\s*INAL/i, /Table 8:/i, 3000);
    const t8Map = new Map<string, number>();
    for (const line of sec8.split(/\r?\n/)) {
      const m = line.match(
        /(T\s*ULU\s*-\d+B|L\s*LAMA\s*-2-C\s*HAT-\d+\s*B|V\s*ICUNA\s*-\d+B|GPT-3\.5-T\s*URBO|GPT-4)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/i,
      );
      if (!m) continue;
      t8Map.set(mapModel(m[1]), Number(m[5]));
    }
    if (t8Map.size !== 11) throw new Error(`mti-bench: expected 11 rows in Table 8, got ${t8Map.size}`);

    const rows: LeaderboardRow[] = parsed5.map((r) => {
      const model = mapModel(r.label);
      const [_sMs, _sMp, sAvg, _bMs, _bMp, bAvg, mMs, mMp, mAvg] = r.nums;
      const ff = t8Map.get(model);
      if (ff === undefined) throw new Error(`mti-bench: missing Table 8 entry for ${model}`);
      return {
        model,
        score: mAvg,
        metrics: {
          multi_step: mMs,
          multi_part: mMp,
          single_task_avg: sAvg,
          batch_prompting_avg: bAvg,
          freeform_rouge_l: ff,
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
