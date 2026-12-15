import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1485.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.19108';

export default {
  benchmark: 'cchall',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CCHall (ACL 2025, Table 3), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    avg_macro_f1: { name: 'Average Macro-F1', unit: '%', better: 'higher' },
    amber_acc: { name: 'AMBER Accuracy', group: 'AMBER', unit: '%', better: 'higher' },
    amber_f1: { name: 'AMBER Macro-F1', group: 'AMBER', unit: '%', better: 'higher' },
    gqa_acc: { name: 'GQA Accuracy', group: 'GQA', unit: '%', better: 'higher' },
    gqa_f1: { name: 'GQA Macro-F1', group: 'GQA', unit: '%', better: 'higher' },
    xflickrco_acc: { name: 'xFlickr&CO Accuracy', group: 'xFlickr&CO', unit: '%', better: 'higher' },
    xflickrco_f1: { name: 'xFlickr&CO Macro-F1', group: 'xFlickr&CO', unit: '%', better: 'higher' },
    xm3600_acc: { name: 'XM3600 Accuracy', group: 'XM3600', unit: '%', better: 'higher' },
    xm3600_f1: { name: 'XM3600 Macro-F1', group: 'XM3600', unit: '%', better: 'higher' },
  },
  headline:
    'Average hallucination detection accuracy (%) across AMBER, GQA, xFlickr&CO, and XM3600 in Table 3 of the CCHall paper (ACL 2025), comparing five prompting and multi-agent strategies across nine multimodal LLMs. Higher is better. Undated GPT-4o and Gemini 1.5 Flash checkpoints are guarded.',
  aliases: {
    'Pixtral-12B-2409': 'pixtral-12b',
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'Qwen2-VL-2B-Instruct': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Idx = text.indexOf('Table 3: The experimental results');
    const sec =
      t3Idx >= 0
        ? text.slice(Math.max(0, t3Idx - 8000), t3Idx)
        : sliceBetween(text, /Random\s+25\.1\s+30\.0/i, /Table 3:/i, 8000);
    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const rawLine of sec.split(/\r?\n/)) {
      const cleaned = rawLine.replace(/[➊➋➌➍]/gu, ' ').trim();
      if (!cleaned || /^Model\b|^Acc\b|^Random\b|^AMBER\b/i.test(cleaned)) continue;
      const hdr = cleaned.match(/^([A-Za-z0-9._-]+(?:-[A-Za-z0-9._-]+)+)\s*\([^)]+\)\s*$/);
      if (hdr && !/^(?:Direct|CoT|SRO|VDGD|HalluciMAD)\b/i.test(hdr[1])) {
        currentModel = hdr[1];
        continue;
      }
      if (!currentModel) continue;
      const parsed = parsePdfRows(cleaned, { minNums: 10, maxNums: 10 });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      const methodMatch = r.label.match(/^(Direct|CoT|SRO|VDGD|HalluciMAD)\b/i);
      if (!methodMatch) continue;
      const [aa, af, ga, gf, xa, xf, ma, mf, avgAcc, avgF1] = r.nums;
      const method = methodMatch[1];
      const isPrompt = /^(?:Direct|CoT)$/i.test(method);
      rows.push({
        model: guardSnapshot(currentModel),
        ...(isPrompt ? { setting: method } : { harness: method }),
        score: avgAcc,
        metrics: {
          avg_macro_f1: avgF1,
          amber_acc: aa,
          amber_f1: af,
          gqa_acc: ga,
          gqa_f1: gf,
          xflickrco_acc: xa,
          xflickrco_f1: xf,
          xm3600_acc: ma,
          xm3600_f1: mf,
        },
      });
    }
    if (rows.length < 40) throw new Error(`cchall: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
