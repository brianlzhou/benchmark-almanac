import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.20.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2404.15592';

function mapModel(method: string, lm: string): string {
  const m = method.trim();
  const l = lm.trim();
  if (/^BLIP-2$/i.test(m) && /FlanT5XL/i.test(l)) return 'BLIP-2 FLAN-T5-XL';
  if (/^BLIP-2$/i.test(m) && /FlanT5XXL/i.test(l)) return 'BLIP-2 FLAN-T5-XXL';
  if (/^InstructBLIP$/i.test(m) && /Vicuna-7B/i.test(l)) return 'InstructBLIP-Vicuna-7B';
  if (/^InstructBLIP$/i.test(m) && /FlanT5XXL/i.test(l)) return 'InstructBLIP FLAN-T5-XXL';
  if (/^LLaVA$/i.test(m) && /Vicuna-7B/i.test(l)) return 'LLaVA-v1-Vicuna-7B';
  if (/^LLaVA-1\.5$/i.test(m) && /Vicuna-7B/i.test(l)) return 'LLaVA-v1.5-7B';
  if (/^LLaVA-1\.5$/i.test(m) && /Vicuna-13B/i.test(l)) return 'LLaVA-v1.5-13B';
  if (/^Qwen-VL-Chat$/i.test(m)) return 'Qwen-VL-Chat';
  if (/^Qwen-VL$/i.test(m)) return 'Qwen-VL-7B-Base';
  if (/^GPT-4V$/i.test(m)) return 'GPT-4V';
  if (/^DEFLATE/i.test(m)) return 'DEFLATE +ImplicitAVE-FT';
  if (/^LAVIN/i.test(m)) return 'LaVIN +ImplicitAVE-FT';
  return `${m} ${l}`.trim();
}

export default {
  benchmark: 'implicitave',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ImplicitAVE (Findings of ACL 2024, Table 4), licensed under CC BY 4.0.',
  parts: {
    clothing: { name: 'Clothing', group: 'Domain', unit: '%', better: 'higher' },
    footwear: { name: 'Footwear', group: 'Domain', unit: '%', better: 'higher' },
    jewelryGa: { name: 'Jewelry & General Apparel', group: 'Domain', unit: '%', better: 'higher' },
    food: { name: 'Food', group: 'Domain', unit: '%', better: 'higher' },
    homeProduct: { name: 'Home Product', group: 'Domain', unit: '%', better: 'higher' },
  },
  headline:
    'Overall micro-F1 (%) across all five ImplicitAVE product domains from Table 4 of the ImplicitAVE paper (Findings of ACL 2024), including zero-shot MLLMs and supervised fine-tuned baselines (DEFLATE and LaVIN). Higher is better.',
  aliases: {
    'BLIP-2 FLAN-T5-XL': 'blip2-flan-t5-xl',
    'BLIP-2 FLAN-T5-XXL': 'blip2-flan-t5-xxl',
    'InstructBLIP-Vicuna-7B': 'instructblip-vicuna-7b',
    'InstructBLIP FLAN-T5-XXL': 'instructblip-flan-t5-xxl',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'Qwen-VL-Chat': 'qwen-vl-chat',
    'GPT-4V': 'gpt-4v',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Method\s+Language Model\s+Clothing\s+Footwear/i,
      /Table 4:\s*Domain-level results/i,
      12000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9.\- ()&]+?)\s{2,}(FlanT5X+L-\d+B|Vicuna-\d+B|Qwen-7B|T5-Base-770M|LLaMA-7B|-)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/,
      );
      if (!m) continue;
      const model = mapModel(m[1], m[2]);
      const [clothing, footwear, jewelryGa, food, homeProduct, all] = m.slice(3, 9).map(Number);
      rows.push({
        model,
        score: all,
        metrics: {
          clothing,
          footwear,
          jewelryGa,
          food,
          homeProduct,
        },
      });
    }

    if (rows.length !== 12) throw new Error(`implicitave: expected 12 rows in Table 4, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
