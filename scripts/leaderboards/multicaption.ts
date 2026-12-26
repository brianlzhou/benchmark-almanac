import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.11220';

// Section 5 explicitly specifies the five zero-shot LLM checkpoints:
// Phi-4 = Phi-4-mini-instruct, Mistral = Mistral-7B-Instruct-v0.3,
// Llama3 = Llama-3.1-8B-Instruct, Gemma = Gemma-7b, Qwen = Qwen2.5-7B-Instruct.
const MODEL_MAP: Record<string, string> = {
  'Phi-4': 'Phi-4-mini-instruct',
  Mistral: 'Mistral-7B-Instruct-v0.3',
  Llama3: 'Llama-3.1-8B-Instruct',
  Gemma: 'Gemma-7B',
  Qwen: 'Qwen2.5-7B-Instruct',
};

export default {
  benchmark: 'multicaption',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MultiCaption (arXiv:${ARXIV}, Table 4), licensed under CC BY 4.0.`,
  parts: {
    monoMacroF1: { name: 'Test Monolingual Macro F1', group: 'Test Splits', unit: '%', better: 'higher' },
    multiMacroF1: { name: 'Test Multilingual Macro F1', group: 'Test Splits', unit: '%', better: 'higher' },
  },
  stats: {
    monoPosF1: { name: 'Test Monolingual Positive F1', unit: '%', better: 'higher' },
    multiPosF1: { name: 'Test Multilingual Positive F1', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Macro F1 (%) averaged across the MultiCaption Test (Monolingual) and Test (Multilingual) splits for off-the-shelf zero-shot LLMs in Table 4 of arXiv:2601.11220 (paper reports 0 to 1, scaled by 100), with per-split Macro F1 in parts and Positive F1 in stats. Higher is better. Task-fine-tuned encoder, NLI, and LLM rows are excluded, and exact checkpoints follow Section 5.',
  aliases: {
    'Phi-4-mini-instruct': 'phi-4-mini',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Gemma-7B': 'gemma-7b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /MultiCaption\s*[-–—]\s*Test \(Monolingual\)/i.test(r.join(' '))),
    );
    if (!t) throw new Error('multicaption: Table 4 not found');

    type Rec = { monoM?: number; monoF1?: number; multiM?: number; multiF1?: number };
    const byModel = new Map<string, Rec>();
    let split: 'val' | 'mono' | 'multi' = 'val';

    for (const r of t.rows) {
      const joined = r.join(' ');
      if (/Test \(Monolingual\)/i.test(joined)) {
        split = 'mono';
        continue;
      }
      if (/Test \(Multilingual\)/i.test(joined)) {
        split = 'multi';
        continue;
      }
      if (split === 'val' || r.length < 6) continue;
      const cat = cleanLtxCell(r[0]);
      const rawModel = cleanLtxCell(r[1]);
      if (!/^Zero-shot LLM$/i.test(cat)) continue;
      const model = MODEL_MAP[rawModel];
      if (!model) continue;
      const posF1 = firstNum(r[4]);
      const macroF1 = firstNum(r[5]);
      if (posF1 === undefined || macroF1 === undefined) continue;
      const rec = byModel.get(model) ?? {};
      if (split === 'mono') {
        rec.monoM = round(macroF1 * 100, 1);
        rec.monoF1 = round(posF1 * 100, 1);
      } else {
        rec.multiM = round(macroF1 * 100, 1);
        rec.multiF1 = round(posF1 * 100, 1);
      }
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (
        rec.monoM === undefined ||
        rec.multiM === undefined ||
        rec.monoF1 === undefined ||
        rec.multiF1 === undefined
      ) {
        continue;
      }
      rows.push({
        model,
        score: round((rec.monoM + rec.multiM) / 2, 2),
        metrics: {
          monoMacroF1: rec.monoM,
          multiMacroF1: rec.multiM,
          monoPosF1: rec.monoF1,
          multiPosF1: rec.multiF1,
        },
      });
    }
    if (rows.length !== 5) throw new Error(`multicaption: expected 5 zero-shot LLM rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
