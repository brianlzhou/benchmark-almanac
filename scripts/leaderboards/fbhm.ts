// FBHM (Functionality Based Hateful Memes) evaluates causal multimodal generalization across 5,000 hateful memes
// spanning 25 rhetorical functionalities and 10 target communities. Table 7 reports FBHM test Macro-F1 (headline) and
// Accuracy alongside FHM and MAMI source-domain scores for zero-shot, 32-shot ICL, PEFT, and LSV setups.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1596.pdf';

const OPEN_BASE_MODELS = ['Qwen3-VL-8B-Instruct', 'Pixtral-12B', 'InternVL3.5-8B'] as const;

const board: Leaderboard = {
  benchmark: 'fbhm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1596/',
  feed: FEED,
  terms: 'Table 7 from the FBHM EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  stats: {
    fbhmAcc: { name: 'FBHM test accuracy', unit: '%', better: 'higher' },
    fhmAcc: { name: 'FHM test accuracy (source domain)', unit: '%', better: 'higher' },
    fhmMf1: { name: 'FHM test Macro-F1 (source domain)', unit: 'score', better: 'higher' },
    mamiAcc: { name: 'MAMI test accuracy (source domain)', unit: '%', better: 'higher' },
    mamiMf1: { name: 'MAMI test Macro-F1 (source domain)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /FBHM test\s+FHM test\s+MAMI test/,
      /Table 7:\s*Comparison of the different approaches\./,
      6000,
    );
    const lines = sec.split(/\r?\n/);

    // First 36 numeric rows correspond to 3 open-source VLMs x 3 variants (BASE, FHM-SFT, MAMI-SFT) x 4 setups (BASE, +PEFT, +ICL, +LSV).
    // Following 5 numeric rows are GPT-4.1-mini (BASE, +ICL), GPT-5-mini (BASE, +ICL), and U-CoT+ (prompting).
    const numRows: { setup: string; vals: number[] }[] = [];
    for (const line of lines) {
      const m = line.match(/(BASE|\+\s*PEFT|\+\s*ICL|\+\s*LSV|prompting)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      numRows.push({ setup: m[1].replace(/\s+/g, ' '), vals: m.slice(2).map(Number) });
    }
    if (numRows.length !== 41) {
      throw new Error(`fbhm: expected 41 numeric rows in Table 7, got ${numRows.length}`);
    }

    const makeMetrics = (v: number[]) => ({
      fbhmAcc: v[0],
      fhmAcc: v[2],
      fhmMf1: v[3],
      mamiAcc: v[4],
      mamiMf1: v[5],
    });

    const rows: LeaderboardRow[] = [];
    OPEN_BASE_MODELS.forEach((baseModel, mIdx) => {
      const block = numRows.slice(mIdx * 12, mIdx * 12 + 4); // BASE variant (stock instruct model)
      for (const item of block) {
        const score = item.vals[1];
        const metrics = makeMetrics(item.vals);
        if (item.setup === 'BASE') {
          rows.push({ model: baseModel, setting: 'Zero-shot', score, metrics });
        } else if (item.setup === '+ ICL') {
          rows.push({ model: baseModel, setting: '32-shot ICL', score, metrics });
        } else if (item.setup === '+ PEFT') {
          rows.push({ model: `${baseModel} (PEFT)`, score, metrics });
        } else if (item.setup === '+ LSV') {
          rows.push({ model: `${baseModel} (LSV)`, score, metrics });
        }
      }
    });

    // Proprietary and prompting baselines (rows 36..40)
    const propSpecs: [number, string, string][] = [
      [36, 'GPT-4.1-mini', 'Zero-shot'],
      [37, 'GPT-4.1-mini', '32-shot ICL'],
      [38, 'GPT-5-mini', 'Zero-shot'],
      [39, 'GPT-5-mini', '32-shot ICL'],
      [40, 'U-CoT+', 'Prompting'],
    ];
    for (const [idx, model, setting] of propSpecs) {
      const item = numRows[idx];
      rows.push({
        model,
        setting,
        score: item.vals[1],
        metrics: makeMetrics(item.vals),
      });
    }

    return rows;
  },
};

export default board;
