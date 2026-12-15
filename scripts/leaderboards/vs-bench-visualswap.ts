import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.15864';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'vs-bench-visualswap',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from VS-Bench / VisualSwap (arXiv:2605.15864, Tables 2, 4, 6, 12, 15 and 17), licensed under CC BY 4.0.',
  parts: {
    mathvista_probe: { name: 'MathVista Probe Acc', group: 'Probe Accuracy', unit: '%', better: 'higher' },
    mathverse_probe: { name: 'MathVerse Probe Acc', group: 'Probe Accuracy', unit: '%', better: 'higher' },
    mathvision_probe: { name: 'MathVision Probe Acc', group: 'Probe Accuracy', unit: '%', better: 'higher' },
    mmmu_pro_probe: { name: 'MMMU-Pro Probe Acc', group: 'Probe Accuracy', unit: '%', better: 'higher' },
  },
  stats: {
    multiTurn: { name: 'Multi-turn natural-language accuracy', unit: '%', better: 'higher' },
    mathvistaMulti: { name: 'MathVista multi-turn accuracy', unit: '%', better: 'higher' },
    mathverseMulti: { name: 'MathVerse multi-turn accuracy', unit: '%', better: 'higher' },
    mathvisionMulti: { name: 'MathVision multi-turn accuracy', unit: '%', better: 'higher' },
    mmmuProMulti: { name: 'MMMU-Pro multi-turn accuracy', unit: '%', better: 'higher' },
    probeParaphrase: { name: 'Probe accuracy across ten prompt paraphrases', unit: '%', better: 'higher' },
    probeSystem: { name: 'Probe accuracy with the system token only', unit: '%', better: 'higher' },
    probeMeaningful: { name: 'Probe accuracy with meaningful high-perplexity text', unit: '%', better: 'higher' },
    probeMeaningless: { name: 'Probe accuracy with meaningless high-perplexity text', unit: '%', better: 'higher' },
    unrelatedProbe: { name: 'Unrelated image detection under Probe', unit: '%', better: 'higher' },
    unrelatedMulti: { name: 'Unrelated image detection under Multi-turn', unit: '%', better: 'higher' },
    avg_base: { name: 'Average Base Accuracy', unit: '%', better: 'higher' },
    avg_drop: { name: 'Average Accuracy Drop (Delta)', unit: '%', better: 'lower' },
  },
  headline:
    'Average Probe accuracy (%) under mid-reasoning image swaps across MathVista, MathVerse, MathVision, and MMMU-Pro from Table 2 of VS-Bench (arXiv:2605.15864). Higher is better. Base accuracy and drop (Delta) are recorded in stats.',
  aliases: {
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
    'Qwen3-VL-32B-Thinking': 'qwen3-vl-32b-thinking',
    'Qwen3-VL-30B-A3B-Instruct': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-30B-A3B-Thinking': 'qwen3-vl-30b-a3b-thinking',
    'Qwen3-VL-235B-A22B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-235B-A22B-Thinking': 'qwen3-vl-235b-a22b',
    'ERNIE-4.5-VL-28B-A3B-Thinking': 'ernie-4-5-vl-28b-a3b-thinking',
    'Kimi-VL-A3B-Instruct': 'kimi-vl-a3b-instruct',
    'Kimi-VL-A3B-Thinking': 'kimi-vl-a3b-thinking',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:\s*Main results on VS-Bench/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Qwen3-VL-8B'),
    );
    if (!tbl) throw new Error('vs-bench-visualswap: Table 2 not found');

    // The supplementary comparisons all use the same four model/variant pairs.
    // Table 18 has no Probe score and does not have an entry in Table 2.
    const t4 = tables.find((t) => /^Table 4\s*: Average accuracy under Probe/.test(t.caption));
    const t6 = tables.find((t) => /^Table 6\s*: Probe accuracy across 10 prompt/.test(t.caption));
    const t12 = tables.find((t) => /^Table 12\s*: Per-benchmark accuracy/.test(t.caption));
    const t15 = tables.find((t) => /^Table 15\s*: Accuracy under five interventions/.test(t.caption));
    const t17 = tables.find((t) => /^Table 17\s*: Detection rate/.test(t.caption));
    if (!t4 || !t6 || !t12 || !t15 || !t17) throw new Error('vs-bench-visualswap: missing comparison table');
    const number = (v: string) => {
      if (!/^\d+(?:\.\d+)?$/.test(v)) throw new Error('vs-bench-visualswap: unexpected cell ' + v);
      return Number(v);
    };
    const supplement = new Map<string, { probe: number; base: number; stats: Record<string, number> }>();
    for (const [model, variant, base, probe, multi] of t4.rows.slice(1)) {
      const key = model + '-' + variant;
      const matches = (r: string[]) => r[0] === model && r[1] === variant;
      const spread = t6.rows.find(matches)?.[2].match(/^([\d.]+)\s*±\s*([\d.]+)$/);
      const multiRow = t12.rows.find(matches);
      const detection = t17.rows.find(matches);
      // Expand the two model column groups without combining Instruct and Thinking.
      const column = t15.rows[1].findIndex((v, i) => v === variant && (t15.rows[0][i] || t15.rows[0][i - 1]) === model);
      if (!spread || !multiRow || !detection || column < 1 || supplement.has(key))
        throw new Error('vs-bench-visualswap: missing comparison for ' + key);
      const intervention = (label: string) => number(t15.rows.find((r) => r[0] === label)?.[column] ?? '');
      if (intervention('Probe (Natural Language)') !== number(probe) ||
          intervention('Multi-turn (Natural Language)') !== number(multi))
        throw new Error('vs-bench-visualswap: inconsistent comparison for ' + key);
      supplement.set(key, { probe: number(probe), base: number(base), stats: {
        multiTurn: number(multi),
        mathvistaMulti: number(multiRow[4]), mathverseMulti: number(multiRow[7]),
        mathvisionMulti: number(multiRow[10]), mmmuProMulti: number(multiRow[13]),
        probeParaphrase: number(spread[1]), probeParaphraseStd: number(spread[2]),
        probeSystem: intervention('Probe (System token only)'),
        probeMeaningful: intervention('Probe (High PPL, meaningful)'),
        probeMeaningless: intervention('Probe (High PPL, meaningless)'),
        unrelatedProbe: number(detection[2]), unrelatedMulti: number(detection[3]),
      } });
    }

    const rows: LeaderboardRow[] = [];
    let curBase = '';
    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (!c0 || /^(Model|MathVista)$/i.test(c0) || isRefRow(c0)) continue;

      let variant = '';
      let numStart = 2;
      if (/^(Instruct|Thinking)$/i.test(c0)) {
        variant = c0;
        numStart = 1;
      } else {
        curBase = c0;
        variant = c1;
        numStart = 2;
      }
      if (!curBase || !/^(Instruct|Thinking)$/i.test(variant)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 15) continue;

      const mvProbe = nums[1];
      const mveProbe = nums[4];
      const mviProbe = nums[7];
      const mmmuProbe = nums[10];
      const avgBase = nums[12];
      const avgProbe = nums[13];
      const avgDrop = nums[14];

      const fullModel =
        curBase.endsWith('Thinker-7B') || curBase.endsWith('Rethinker-7B')
          ? curBase
          : `${curBase}-${variant}`;

      const extra = supplement.get(fullModel);
      if (extra && (extra.probe !== avgProbe || extra.base !== avgBase))
        throw new Error('vs-bench-visualswap: main comparison mismatch for ' + fullModel);
      rows.push({
        model: fullModel,
        score: avgProbe,
        metrics: {
          mathvista_probe: mvProbe,
          mathverse_probe: mveProbe,
          mathvision_probe: mviProbe,
          mmmu_pro_probe: mmmuProbe,
          avg_base: avgBase,
          avg_drop: avgDrop,
          ...extra?.stats,
        },
      });
    }
    if (rows.length !== 15) {
      throw new Error(`vs-bench-visualswap: expected 15 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
