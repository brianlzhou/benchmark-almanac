import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.583.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.14556';

function canonicalCitalawModel(raw: string): string {
  const s = raw.trim();
  if (/^Hanfei$/i.test(s)) return 'HanFei';
  return guardSnapshot(s);
}

interface SplitRow {
  mauve: number;
  citalaw: number;
  avg: number;
}

export default {
  benchmark: 'citalaw',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from CitaLaw (ACL 2025 Findings, 2025.findings-acl.583, Tables 2, 3, and 4), licensed under CC BY 4.0.',
  parts: {
    layperson_avg: { name: 'Layperson Overall Avg', group: 'Dataset Overall', unit: 'score', better: 'higher' },
    practitioner_avg: { name: 'Practitioner Overall Avg', group: 'Dataset Overall', unit: 'score', better: 'higher' },
    layperson_citalaw: { name: 'Layperson CitaLaw Score', group: 'Citation Alignment', unit: 'score', better: 'higher' },
    practitioner_citalaw: { name: 'Practitioner CitaLaw Score', group: 'Citation Alignment', unit: 'score', better: 'higher' },
    layperson_mauve: { name: 'Layperson MAUVE', group: 'Fluency', unit: 'score', better: 'higher' },
    practitioner_mauve: { name: 'Practitioner MAUVE', group: 'Fluency', unit: 'score', better: 'higher' },
  },
  headline:
    'Unweighted mean of Layperson (Table 2) and Practitioner (Table 3) All Avg scores (0 to 100 scale) under the shared Citation-Guided Generation (CGG) retrieval-augmented protocol from the CitaLaw paper (ACL 2025 Findings). Higher is better. Exact open-domain checkpoints follow Table 4 (Llama-3-8B-Instruct and Qwen2-7B-Instruct).',
  aliases: {
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /Metric\s+Fluency\s+Correctness\s+Citation\s+All/i, /Table 2:/i, 3500);
    const sec3 = sliceBetween(text, /Citac\s+Citaa\s+Citad\s+Avg/i, /Table 3:/i, 3500);

    const parseTable = (sec: string, numCount: number, citalawIdx: number, avgIdx: number): Map<string, SplitRow> => {
      const out = new Map<string, SplitRow>();
      let currentOpen: string | null = null;
      for (const line of sec.split(/\r?\n/)) {
        if (/\bLlama3\b/i.test(line)) currentOpen = 'Llama-3-8B-Instruct';
        else if (/\bQwen2\b/i.test(line)) currentOpen = 'Qwen2-7B-Instruct';
        else if (/DISC-LawLLM/i.test(line)) currentOpen = null;

        const m = line.match(
          /^\s*(?:Llama3|Qwen2|Legal LLM|\(Llam3-8B-Instruct\)|\(Qwen2-7B-Instruct\)|\(CGG\s*\))?\s*([A-Za-z0-9._-]+)\s+((?:\d+\.\d+\s*){10,13})\s*$/,
        );
        if (!m) continue;
        const tok = m[1].trim();
        const nums = m[2].trim().split(/\s+/).map(Number);
        if (nums.length !== numCount) continue;

        if (/^(?:CloseBook|ARG-Q|ARG-QA)$/i.test(tok)) continue;
        const model = /^CGG$/i.test(tok) ? currentOpen : canonicalCitalawModel(tok);
        if (!model) continue;
        out.set(model, {
          mauve: nums[0],
          citalaw: nums[citalawIdx],
          avg: nums[avgIdx],
        });
      }
      return out;
    };

    const lay = parseTable(sec2, 10, 8, 9);
    const prac = parseTable(sec3, 13, 8, 12);
    if (lay.size !== 9 || prac.size !== 9) {
      throw new Error(`citalaw: expected 9 models in Tables 2 and 3, got ${lay.size}/${prac.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, l] of lay) {
      const p = prac.get(model);
      if (!p) throw new Error(`citalaw: missing Practitioner row for ${model}`);
      rows.push({
        model,
        score: round((l.avg + p.avg) / 2, 2),
        metrics: {
          layperson_avg: l.avg,
          practitioner_avg: p.avg,
          layperson_citalaw: l.citalaw,
          practitioner_citalaw: p.citalaw,
          layperson_mauve: l.mauve,
          practitioner_mauve: p.mauve,
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
