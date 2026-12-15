import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.726.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2305.14057';

function normalizeModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^BERTYFCC-15M/i.test(s)) return 'BERT-YFCC-15M';
  if (/^(?:OPT|GPT)YFCC-15M/i.test(s)) return 'OPT-YFCC-15M';
  if (/^CLIPYFCC-15M/i.test(s)) return 'CLIP-YFCC-15M';
  if (/^BERT-base\b/i.test(s)) return 'BERT-base';
  if (/^BERT-large\b/i.test(s)) return 'BERT-large';
  if (/^RoBERTa-base\b/i.test(s)) return 'RoBERTa-base';
  if (/^RoBERTa-large\b/i.test(s)) return 'RoBERTa-large';
  const opt = s.match(/^OPT\s*\(\s*([\d.]+[MB])\s*\)$/i);
  if (opt) {
    const sz = opt[1].toUpperCase();
    // Prevent OPT-13B (not in catalog) from fuzzy-colliding with opt-1-3b (1.3B) when punctuation is stripped.
    if (sz === '13B') return 'OPT-13B-Meta';
    return `OPT-${sz}`;
  }
  const l1 = s.match(/^LLaMa-1\s*\(\s*(\d+B)\s*\)$/i);
  if (l1) return `LLaMA-${l1[1].toUpperCase()}`;
  const vic = s.match(/^Vicuna-v1\.3\s*\(\s*(\d+B)\s*\)$/i);
  if (vic) return `Vicuna-${vic[1].toUpperCase()}-v1.3`;
  const l2 = s.match(/^LLaMa-2\s*\(\s*(\d+B)\s*\)$/i);
  if (l2) return `Llama-2-${l2[1].toUpperCase()}`;
  const l2c = s.match(/^LLaMa-2-Chat\s*\(\s*(\d+B)\s*\)$/i);
  if (l2c) return `Llama-2-${l2c[1].toUpperCase()}-Chat`;
  if (/^CLIP-ViT\/B-32\b/i.test(s)) return 'CLIP-ViT-B/32';
  if (/^DeCLIP-ViT\/B-32\b/i.test(s)) return 'DeCLIP-ViT-B/32';
  if (/^CLIP-ViT\/L-14\b/i.test(s)) return 'CLIP-ViT-L/14';
  if (/^BLIP-base\b/i.test(s)) return 'BLIP-base-COCO-ITM';
  return guardSnapshot(s);
}

export default {
  benchmark: 'vec-physical-concepts',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from VEC (ACL Anthology 2023.emnlp-main.726, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    visualAvg: { name: 'Visual Average', group: 'Category', unit: '%', better: 'higher' },
    embodiedAvg: { name: 'Embodied Average', group: 'Category', unit: '%', better: 'higher' },
    color: { name: 'Color', group: 'Visual', unit: '%', better: 'higher' },
    shape: { name: 'Shape', group: 'Visual', unit: '%', better: 'higher' },
    size: { name: 'Size', group: 'Visual', unit: '%', better: 'higher' },
    height: { name: 'Height', group: 'Visual', unit: '%', better: 'higher' },
    material: { name: 'Material', group: 'Visual', unit: '%', better: 'higher' },
    mass: { name: 'Mass', group: 'Embodied', unit: '%', better: 'higher' },
    temperature: { name: 'Temperature', group: 'Embodied', unit: '%', better: 'higher' },
    hardness: { name: 'Hardness', group: 'Embodied', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted zero-shot macro-average accuracy (%) across all eight physical concept properties (five visual properties in Table 2 and three embodied properties in Table 3) of the VEC paper (EMNLP 2023). Higher is better.',
  aliases: {
    'BERT-base': 'bert-base',
    'BERT-large': 'bert-large',
    'RoBERTa-base': 'roberta-base',
    'RoBERTa-large': 'roberta-large',
    'OPT-1.3B': 'opt-1-3b',
    'OPT-175B': 'opt-175b',
    'LLaMA-7B': 'llama-7b',
    'LLaMA-13B': 'llama-13b',
    'Vicuna-13B-v1.3': 'vicuna-13b-v1-3',
    'Llama-2-7B': 'llama-2-7b',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B': 'llama-2-13b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'CLIP-ViT-B/32': 'clip-vit-b-32',
    'CLIP-ViT-L/14': 'clip-vit-large-patch14',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Model \(# of Param\.\)\s+Color\s+Shape\s+Size/i, /Table 2:\s*Zero-shot probing results/i, 4500);
    const t3Sec = sliceBetween(text, /Model \(# of Param\.\)\s+Mass\s+Temperature\s+Hardness/i, /Table 3:\s*Zero-shot results on embodied/i, 4500);

    const visual = new Map<string, [number, number, number, number, number, number]>();
    const order: string[] = [];
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = normalizeModel(m[1]);
      visual.set(model, [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]), Number(m[7])]);
      order.push(model);
    }

    const embodied = new Map<string, [number, number, number, number]>();
    for (const line of t3Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = normalizeModel(m[1]);
      embodied.set(model, [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])]);
    }

    if (order.length !== 23 || embodied.size !== 23) {
      throw new Error(`vec-physical-concepts: expected 23 models in Table 2 (${order.length}) and Table 3 (${embodied.size})`);
    }
    return order.map((model) => {
      const v = visual.get(model)!;
      const e = embodied.get(model);
      if (!e) throw new Error(`vec-physical-concepts: missing Table 3 row for ${model}`);
      const [color, shape, size, height, material, visualAvg] = v;
      const [mass, temperature, hardness, embodiedAvg] = e;
      return {
        model: guardSnapshot(model),
        score: round((color + shape + size + height + material + mass + temperature + hardness) / 8, 2),
        metrics: { visualAvg, embodiedAvg, color, shape, size, height, material, mass, temperature, hardness },
      };
    });
  },
} satisfies Leaderboard;
