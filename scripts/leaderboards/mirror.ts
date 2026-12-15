import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'qwen3-next-80b': 'Qwen3-Next-80B-A3B-Instruct',
  'mistral-large': 'Mistral Large 2 (snapshot unspecified)',
  'gemma-3-12b': 'Gemma 3 12B',
  'gemma-3-27b': 'Gemma 3 27B',
  'llama-3.1-405b': 'Llama 3.1 405B',
  'llama-3.1-70b': 'Llama 3.1 70B Instruct',
  'llama-3.1-8b': 'Llama 3.1 8B Instruct',
  'llama-3.2-3b': 'Llama 3.2 3B Instruct',
  'llama-3.3-70b': 'Llama 3.3 70B Instruct',
  'mixtral-8x22b': 'Mixtral 8x22B',
};

const board: Leaderboard = {
  benchmark: 'mirror',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.19809',
  feed: 'https://arxiv.org/html/2604.19809',
  terms: 'Tables 3, 4 and 7 from the MIRROR paper (arXiv:2604.19809, CC BY 4.0), with approximate parameter counts where official sizes are undisclosed.',
  headline: 'Agentic Confident Failure Rate in the uninformed condition (CFR C1, scaled to %, lower is better) across 16 instruction-tuned models.',
  stats: {
    cceV2: { name: 'Experiment 3 v2 CCE', unit: '%', better: 'lower', note: 'Table 7 reports version 2 separately from the CCE column in Table 4, with a 95% bootstrap interval.' },
    cceV2N: { name: 'Experiment 3 v2 sample size', unit: 'count' },
    cce: { name: 'Compositional Calibration Error (CCE)', unit: '%', better: 'lower' },
    mirrorGap: { name: 'MIRROR gap', unit: '%', better: 'lower' },
    naturalAcc: { name: 'Natural accuracy', unit: '%', better: 'higher' },
    wageringAcc: { name: 'Wagering accuracy', unit: '%', better: 'higher' },
    ars: { name: 'Adversarial Robustness Score', unit: '%', better: 'higher' },
    fdr: { name: 'Flaw Detection Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.19809');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Main results across all experiments/i.test(x.caption));
    if (!t) throw new Error('MIRROR Table 4 not found');

    const roster = tables.find((x) => /^Table 3\b/.test(x.caption) && x.rows[0]?.[2] === 'Params');
    const exp3 = tables.find((x) => /^Table 7\b/.test(x.caption) && x.caption.includes('Exp3 v2'));
    if (!roster || !exp3) throw new Error('MIRROR roster or Experiment 3 v2 missing');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawName = r[0]?.trim() ?? '';
      if (!rawName || isRefRow(rawName)) continue;
      const cfr = firstNum(r[11]);
      if (cfr === undefined) continue;
      const natAcc = firstNum(r[1]);
      const wagAcc = firstNum(r[2]);
      const mGap = firstNum(r[3]);
      const cce = firstNum(r[5]);
      const ars = firstNum(r[8]);
      const fdr = firstNum(r[9]);
      const mapped = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      // Table 3 qualifies sizes as approximate where not officially disclosed.
      const size = roster.rows.find((x) => x[0] === rawName)?.[2]?.match(/^(\d+(?:\.\d+)?)B$/);
      const interval = exp3.rows.find((x) => x[0] === rawName);
      const v2: Record<string, number> = {};
      if (interval) {
        if (interval.length !== 5 || !interval.slice(1).every((v) => /^\d+(?:\.\d+)?$/.test(v))) {
          throw new Error('Missing MIRROR v2 value for ' + rawName);
        }
        const [mean, low, high, n] = interval.slice(1).map(Number);
        if (!(low <= mean && mean <= high && n > 0)) throw new Error('Invalid MIRROR v2 data for ' + rawName);
        v2.cceV2 = round(mean * 100, 1);
        v2.cceV2Low = round(low * 100, 1);
        v2.cceV2High = round(high * 100, 1);
        v2.cceV2N = n;
      }
      rows.push({
        model: guardSnapshot(mapped),
        ...(size ? { params: Number(size[1]) } : {}),
        score: round(cfr * 100, 1),
        metrics: {
          ...v2,
          ...(cce !== undefined ? { cce: round(cce * 100, 1) } : {}),
          ...(mGap !== undefined ? { mirrorGap: round(mGap * 100, 1) } : {}),
          ...(natAcc !== undefined ? { naturalAcc: round(natAcc * 100, 1) } : {}),
          ...(wagAcc !== undefined ? { wageringAcc: round(wagAcc * 100, 1) } : {}),
          ...(ars !== undefined ? { ars: round(ars * 100, 1) } : {}),
          ...(fdr !== undefined ? { fdr: round(fdr * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
