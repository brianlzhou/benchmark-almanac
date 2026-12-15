import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.26136';

interface SplitNums {
  rec: number;
  prec: number;
  map: number;
  mdAcc: number;
  f1: number;
}

function parseSplitTable(rows: string[][]): Map<string, { isEncoder: boolean; settings: Record<string, SplitNums> }> {
  const out = new Map<string, { isEncoder: boolean; settings: Record<string, SplitNums> }>();
  let isEncoder = false;
  for (const r of rows.slice(2)) {
    if (r.length < 7) continue;
    const raw = cleanLtxCell(r[1] ?? '');
    if (!raw) continue;
    if (/^Encoder-based Models/i.test(raw)) {
      isEncoder = true;
      continue;
    }
    if (/^Generative LLM/i.test(raw)) {
      isEncoder = false;
      continue;
    }
    const settings: Record<string, SplitNums> = {};
    const blocks: [string, number][] = isEncoder
      ? [['Fine-tuned', 2]]
      : [
          ['Zero-shot', 2],
          ['Zero-shot CoT', 7],
          ['Few-shot 5', 12],
        ];
    for (const [setting, offset] of blocks) {
      const vals = r.slice(offset, offset + 5).map(firstNum);
      if (vals.every((x) => x !== undefined)) {
        const v = vals as number[];
        settings[setting] = { rec: v[0], prec: v[1], map: v[2], mdAcc: v[3], f1: v[4] };
      }
    }
    if (Object.keys(settings).length) {
      out.set(raw, { isEncoder, settings });
    }
  }
  return out;
}

function mapModel(raw: string, isEncoder: boolean): string {
  if (isEncoder) return `${raw} (MIMIC-IV fine-tuned)`;
  if (raw === 'Llama 3.1-8B') return 'Llama-3.1-8B (base)';
  if (raw === 'Llama 3.1-8B-Instruct') return 'Llama-3.1-8B-Instruct';
  if (raw === 'Llama 3.1-70B') return 'Llama-3.1-70B';
  if (raw === 'Llama 3.1-70B-Instruct') return 'Llama-3.1-70B-Instruct';
  if (raw === 'Mistral-7B') return guardSnapshot('Mistral-7B');
  if (raw === 'Mistral-7B-Instruct') return 'Mistral-7B-Instruct (version unspecified)';
  if (raw === 'Mistral-Nemo-13B') return 'Mistral-Nemo-Base-2407';
  if (raw === 'Mistral-Nemo-13B-Instruct') return 'Mistral-Nemo-Instruct-2407';
  if (raw === 'Qwen2-7B') return 'Qwen2-7B';
  if (raw === 'Qwen2-7B-Instruct') return 'Qwen2-7B-Instruct';
  if (raw === 'Qwen2-72B') return 'Qwen2-72B (base)';
  if (raw === 'Qwen2-72B-Instruct') return 'Qwen2-72B-Instruct';
  return raw;
}

export default {
  benchmark: 'clinibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CliniBench (arXiv:${ARXIV}, Tables 2 and 11), licensed under CC BY-NC-ND 4.0.`,
  parts: {
    hospF1: { name: 'HOSP Macro F1', group: 'HOSP Split', unit: 'score', better: 'higher' },
    hospMap: { name: 'HOSP MAP', group: 'HOSP Split', unit: 'score', better: 'higher' },
    hospMdAcc: { name: 'HOSP Main Diagnosis Acc', group: 'HOSP Split', unit: '%', better: 'higher' },
    hospRec: { name: 'HOSP Recall', group: 'HOSP Split', unit: 'score', better: 'higher' },
    hospPrec: { name: 'HOSP Precision', group: 'HOSP Split', unit: 'score', better: 'higher' },
    icuF1: { name: 'ICU Macro F1', group: 'ICU Split', unit: 'score', better: 'higher' },
    icuMap: { name: 'ICU MAP', group: 'ICU Split', unit: 'score', better: 'higher' },
    icuMdAcc: { name: 'ICU Main Diagnosis Acc', group: 'ICU Split', unit: '%', better: 'higher' },
    icuRec: { name: 'ICU Recall', group: 'ICU Split', unit: 'score', better: 'higher' },
    icuPrec: { name: 'ICU Precision', group: 'ICU Split', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Macro F1 (0 to 100 scale) averaged across the HOSP (Table 2) and ICU (Table 11) discharge-diagnosis splits of CliniBench (arXiv:2509.26136) for each model and evaluation setting, with per-split F1, MAP, main-diagnosis accuracy, recall, and precision in parts. Higher is better. Encoder classifiers fine-tuned on MIMIC-IV and uncataloged base or unspecified-version checkpoints remain separate from off-the-shelf catalog models.',
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B': 'llama-3-1-70b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Mistral-Nemo-Base-2407': 'mistral-nemo-base-2407',
    'Mistral-Nemo-Instruct-2407': 'mistral-nemo',
    'Qwen2-7B': 'qwen2-7b',
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'Qwen2-72B-Instruct': 'qwen2-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const hospTbl = tables.find(
      (tbl) => /Table 2:/i.test(tbl.caption) && /HOSP/i.test(tbl.caption),
    );
    const icuTbl = tables.find(
      (tbl) => /Table 11:/i.test(tbl.caption) && /ICU/i.test(tbl.caption),
    );
    if (!hospTbl || !icuTbl) throw new Error('clinibench: Table 2 or Table 11 not found');

    const hosp = parseSplitTable(hospTbl.rows);
    const icu = parseSplitTable(icuTbl.rows);

    const rows: LeaderboardRow[] = [];
    for (const [raw, hEntry] of hosp.entries()) {
      const iEntry = icu.get(raw);
      if (!iEntry) continue;
      for (const [setting, hNums] of Object.entries(hEntry.settings)) {
        const iNums = iEntry.settings[setting];
        if (!iNums) continue;
        rows.push({
          model: mapModel(raw, hEntry.isEncoder),
          setting,
          score: round((hNums.f1 + iNums.f1) / 2, 2),
          metrics: {
            hospF1: hNums.f1,
            hospMap: hNums.map,
            hospMdAcc: hNums.mdAcc,
            hospRec: hNums.rec,
            hospPrec: hNums.prec,
            icuF1: iNums.f1,
            icuMap: iNums.map,
            icuMdAcc: iNums.mdAcc,
            icuRec: iNums.rec,
            icuPrec: iNums.prec,
          },
        });
      }
    }
    // 6 fine-tuned encoder rows + 12 generative LLMs * 3 settings = 42 rows
    if (rows.length !== 42) throw new Error(`clinibench: expected 42 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
