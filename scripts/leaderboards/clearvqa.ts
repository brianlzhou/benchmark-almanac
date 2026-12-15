import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.182.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.13773';

export default {
  benchmark: 'clearvqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ClearVQA (ACL Anthology 2025.acl-long.182, Table 1), licensed under CC BY 4.0.',
  parts: {
    refer: { name: 'Referential Ambiguity', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    intent: { name: 'Intent Underspecification', group: 'Ambiguity Type', unit: '%', better: 'higher' },
    spell: { name: 'Spelling Ambiguity', group: 'Ambiguity Type', unit: '%', better: 'higher' },
  },
  stats: {
    em: { name: 'Exact Match', unit: '%', better: 'higher' },
  },
  headline:
    'Overall VQA Score (%) across referential, intent, and spelling ambiguity categories in Table 1 of the ClearVQA paper (ACL Anthology 2025.acl-long.182), alongside Exact Match accuracy.',
  aliases: {
    'BLIP2 (Flan-T5-XXL)': 'blip2-flan-t5-xxl',
    'InstructBLIP (Vicuna-13B)': 'instructblip-vicuna-13b',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'LLaVA-Next-34B': 'llava-v1-6-34b',
    'LLaVA-Next-13B': 'llava-v1-6-vicuna-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /VL Model\s+Base LLM\s+Refer\s+Intent\s+Spell/i,
      /Table 1:\s*The overall performance of our model/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(Flan-T5-XXL|Qwen-7B|Vicuna[- ]13B|Vicuna-7B|Hermes-2-Yi-34B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]).replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '').trim();
      const baseLlm = cleanCell(m[2]).replace(/\s+/g, '-');
      const [refer, intent, spell, vqa, em] = m.slice(3, 8).map(Number);

      let model = rawName;
      if (/^BLIP2$/i.test(rawName)) model = `BLIP2 (${baseLlm})`;
      else if (/^InstructBLIP$/i.test(rawName)) model = `InstructBLIP (${baseLlm})`;
      else if (/^Stengel-Eskin/i.test(rawName)) model = `Stengel-Eskin et al. (${baseLlm})`;

      rows.push({
        model: guardSnapshot(model),
        score: vqa,
        metrics: { refer, intent, spell, em },
      });
    }
    if (rows.length !== 14) throw new Error(`clearvqa: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
