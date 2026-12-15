import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.tacl-1.2.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.11133';

interface MappedModel {
  model: string;
  setting?: string;
}

function mapMonacoModel(raw: string): MappedModel {
  const s = cleanCell(raw);
  if (/^GPT-5\s*\(2025-08\)$/i.test(s)) return { model: 'GPT-5', setting: 'medium reasoning' };
  if (/^O3\s*\(2025-05\)$/i.test(s)) return { model: 'o3' };
  if (/^O4-MINI\s*\(2025-04\)$/i.test(s)) return { model: 'o4-mini' };
  if (/^O3-MINI\s*\(2025-04\)$/i.test(s)) return { model: 'o3-mini' };
  if (/^CLAUDE 4-OPUS\s*\(2025-07\)$/i.test(s)) return { model: 'Claude Opus 4', setting: 'extended thinking (6k)' };
  if (/^GEMINI 2\.5-PRO\s*\(2025-07\)$/i.test(s)) {
    return { model: 'Gemini 2.5 Pro (2025-07, snapshot unspecified)', setting: 'dynamic thinking' };
  }
  if (/^GEMINI 2\.5-FLASH\s*\(2025-07\)$/i.test(s)) {
    return { model: 'Gemini 2.5 Flash (2025-07, snapshot unspecified)', setting: 'dynamic thinking' };
  }
  if (/^DEEPSEEK-R1$/i.test(s)) return { model: guardSnapshot('DeepSeek-R1') };
  if (/^GPT-4O\s*\(2025-03\)$/i.test(s)) return { model: 'GPT-4o (2025-03, snapshot unspecified)', setting: 'zero-shot' };
  if (/^GPT-4 TURBO\s*\(2024-05\)$/i.test(s)) {
    return { model: 'GPT-4-Turbo (2024-05, snapshot unspecified)', setting: 'zero-shot' };
  }
  if (/^DEEPSEEK-V3$/i.test(s)) return { model: guardSnapshot('DeepSeek-V3'), setting: 'zero-shot' };
  if (/^LLAMA 3\.1-405B$/i.test(s)) return { model: 'Llama 3.1-405B', setting: 'zero-shot' };
  if (/^LLAMA 3-70B$/i.test(s)) return { model: 'Llama 3-70B', setting: 'zero-shot' };
  if (/^QWEN 2\.5-72B$/i.test(s)) return { model: 'Qwen2.5-72B', setting: 'zero-shot' };
  if (/^QWEN 2-72B$/i.test(s)) return { model: 'Qwen2-72B', setting: 'zero-shot' };
  return { model: guardSnapshot(s) };
}

export default {
  benchmark: 'monaco',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MoNaCo (ACL Anthology 2026.tacl-1.2, Table 4), licensed under CC BY 4.0.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  headline:
    'Answer F1 (%) across all 1,315 multi-document aggregation questions in Table 4 of the MoNaCo paper (ACL Anthology 2026.tacl-1.2), including both default and few-shot reasoning-chain runs for non-reasoning models. Models with only evaluation month labels or no snapshot date (GPT-4o, GPT-4-Turbo, Gemini 2.5 Pro/Flash, DeepSeek-R1/V3) are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    o3: 'o3',
    'o4-mini': 'o4-mini',
    'o3-mini': 'o3-mini',
    'Claude Opus 4': 'claude-opus-4',
    'Llama 3.1-405B': 'llama-3-1-405b',
    'Llama 3-70B': 'llama-3-70b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Qwen2-72B': 'qwen2-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Precision\s+Recall\s+F1/i,
      /Table 4:\s*Performance on MONACO of reasoning/i,
      5000,
    );
    const rowRe =
      /(GPT-5\s*\(2025-08\)|O3\s*\(2025-05\)|O4-MINI\s*\(2025-04\)|O3-MINI\s*\(2025-04\)|CLAUDE 4-OPUS\s*\(2025-07\)|GEMINI 2\.5-PRO\s*\(2025-07\)|GEMINI 2\.5-FLASH\s*\(2025-07\)|DEEPSEEK-R1|GPT-4O\s*\(2025-03\)|GPT-4 TURBO\s*\(2024-05\)|DEEPSEEK-V3|LLAMA 3\.1-405B|LLAMA 3-70B|QWEN 2\.5-72B|QWEN 2-72B|\+\s*few shot chains)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/i;

    const rows: LeaderboardRow[] = [];
    let lastModel: string | null = null;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const label = cleanCell(m[1]);
      const prec = Number(m[2]);
      const rec = Number(m[3]);
      const f1 = Number(m[4]);
      if (/^\+\s*few shot chains$/i.test(label)) {
        if (!lastModel) continue;
        rows.push({
          model: lastModel,
          setting: 'few-shot chains',
          score: f1,
          metrics: { precision: prec, recall: rec },
        });
      } else {
        const mapped = mapMonacoModel(label);
        lastModel = mapped.model;
        rows.push({
          model: mapped.model,
          ...(mapped.setting ? { setting: mapped.setting } : {}),
          score: f1,
          metrics: { precision: prec, recall: rec },
        });
      }
    }
    if (rows.length !== 22) throw new Error(`monaco: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
