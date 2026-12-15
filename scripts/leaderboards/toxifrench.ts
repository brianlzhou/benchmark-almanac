import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1074.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.11281';

export default {
  benchmark: 'toxifrench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from TOXIFRENCH (ACL 2026 Findings, Table 3), licensed under CC BY 4.0.`,
  parts: {
    nontoxic_f1: { name: 'Non-Toxic F1', unit: '%', better: 'higher' },
    toxic_f1: { name: 'Toxic F1', unit: '%', better: 'higher' },
  },
  headline:
    'Balanced accuracy (%) on the 1,388-sample human-verified TOXIFRENCH evaluation split from Table 3 (ACL 2026 Findings), converted from decimal fractions to percentages alongside per-class F1 scores. Undated GPT-4o, GPT-4o-mini, DeepSeek-R1, DeepSeek-V3, Mistral Large, Mistral-7B-Instruct, Gemini-1.5-Pro, Gemini-2.5-Flash, and unspecified Qwen3-4B checkpoints are guarded.',
  aliases: {
    'Qwen-2.5-3B (Inst.)': 'qwen2-5-3b',
    'Qwen-2.5-7B (Inst.)': 'qwen2-5-7b',
    'o4-mini': 'o4-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Class 0\s+Class 1\s+Acc\./i,
      /Table 3:\s*Evaluation on T\s*OXI\s*F\s*RENCH/i,
      4000,
    );
    const rows = [];
    for (const line of sec.split(/\r?\n/)) {
      const right = line.slice(50);
      const m = right.match(
        /^\s*(gpt-4o-mini|gpt-4o|deepseek-R1|deepseek-V3|mistral large|gemini-1\.5-pro|gemini-2\.5-flash|o4-mini|Mistral-7B-Instruct|Qwen-2\.5-3B \(Inst\.\)|Qwen-2\.5-7B \(Inst\.\)|Qwen-3-4B \(Inst\.\)|llamaguard|CamemBERT \(Ours\s*\)|CamemBERT \(Ext\. I\)|CamemBERT \(Ext\. II\)|mistral moderation|openai omni|perspective)\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s*$/i,
      );
      if (!m) continue;
      const rawModel = m[1].replace(/\s+\)/g, ')').trim();
      const model = /^Qwen-3-4B \(Inst\.\)$/i.test(rawModel) ? 'Qwen3-4B (snapshot unspecified)' : guardSnapshot(rawModel);
      rows.push({
        model,
        score: round(Number(m[8]) * 100, 1),
        metrics: {
          nontoxic_f1: round(Number(m[4]) * 100, 1),
          toxic_f1: round(Number(m[7]) * 100, 1),
        },
      });
    }
    if (rows.length < 15) throw new Error(`toxifrench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
