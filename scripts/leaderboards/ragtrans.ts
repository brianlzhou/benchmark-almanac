import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.313.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.04342';

export default {
  benchmark: 'ragtrans',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from RAGtrans (EMNLP 2025 Findings, Table 3), licensed under CC BY 4.0.',
  parts: {
    en_zh_comet: { name: 'En-Zh COMET', group: 'COMET', unit: 'score', better: 'higher' },
    en_de_comet: { name: 'En-De COMET', group: 'COMET', unit: 'score', better: 'higher' },
    en_zh_bleu: { name: 'En-Zh BLEU', group: 'BLEU', unit: 'score', better: 'higher' },
    en_de_bleu: { name: 'En-De BLEU', group: 'BLEU', unit: 'score', better: 'higher' },
    en_zh_grb: { name: 'En-Zh GRB', group: 'LLM Judge', unit: 'score', better: 'higher' },
    en_de_grb: { name: 'En-De GRB', group: 'LLM Judge', unit: 'score', better: 'higher' },
    en_zh_grf: { name: 'En-Zh GRF', group: 'LLM Judge', unit: 'score', better: 'higher' },
    en_de_grf: { name: 'En-De GRF', group: 'LLM Judge', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean COMET score (0 to 100 scale) averaged across En-Zh and En-De translation directions and all five document settings (empty, noisy, golden English, golden Chinese, golden German) in Table 3 of the RAGtrans paper (EMNLP 2025 Findings). Higher is better. Zero-shot backbones map to Section 4.1 footnotes (Qwen2.5-7B-Instruct, Qwen2.5-14B-Instruct, hfl/llama-3-chinese-8b-instruct-v3, and Mistral-7B-Instruct-v0.3), while SFT and SFT+CSC fine-tuned models are kept separate.',
  aliases: {
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /English⇒Chinese \(En⇒Zh\)/i, /Table 3:/i, 6000);
    const acc = new Map<string, number[][]>();

    const mapName = (raw: string): string => {
      if (/^Qwen2\.5-7B$/i.test(raw)) return 'Qwen2.5-7B-Instruct';
      if (/^Qwen2\.5-14B$/i.test(raw)) return 'Qwen2.5-14B-Instruct';
      if (/^LLama-3-8B$/i.test(raw)) return 'Llama-3-Chinese-8B-Instruct-v3';
      if (/^Mistral-7B$/i.test(raw)) return 'Mistral-7B-Instruct-v0.3';
      return guardSnapshot(raw);
    };

    const setups = ['', ' +SFT', ' +SFT+CSC'];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*\d+\s+(Qwen2\.5-7B|Qwen2\.5-14B|LLama-3-8B|Mistral-7B)\s+(.+)$/);
      if (!m) continue;
      const baseModel = mapName(m[1]);
      const quads = [...m[2].matchAll(/(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s*\/\s*(\d+\.\d+)/g)].map(
        (qm) => [Number(qm[1]), Number(qm[2]), Number(qm[3]), Number(qm[4])],
      );
      if (quads.length !== 6) continue;
      for (let s = 0; s < 3; s++) {
        const key = `${baseModel}${setups[s]}`;
        const zh = quads[s];
        const de = quads[s + 3];
        if (!acc.has(key)) acc.set(key, []);
        acc.get(key)!.push([...zh, ...de]);
      }
    }

    const avgCol = (mat: number[][], col: number) =>
      round(mat.reduce((sum, r) => sum + r[col], 0) / mat.length, 2);

    const rows: LeaderboardRow[] = [];
    for (const [model, mat] of acc) {
      if (mat.length !== 5) continue;
      const zhBleu = avgCol(mat, 0);
      const zhComet = avgCol(mat, 1);
      const zhGrb = avgCol(mat, 2);
      const zhGrf = avgCol(mat, 3);
      const deBleu = avgCol(mat, 4);
      const deComet = avgCol(mat, 5);
      const deGrb = avgCol(mat, 6);
      const deGrf = avgCol(mat, 7);
      rows.push({
        model,
        score: round((zhComet + deComet) / 2, 2),
        metrics: {
          en_zh_comet: zhComet,
          en_de_comet: deComet,
          en_zh_bleu: zhBleu,
          en_de_bleu: deBleu,
          en_zh_grb: zhGrb,
          en_de_grb: deGrb,
          en_zh_grf: zhGrf,
          en_de_grf: deGrf,
        },
      });
    }
    if (rows.length !== 12) throw new Error(`ragtrans: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
