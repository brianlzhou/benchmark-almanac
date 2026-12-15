// The source reports no overall score. The headline is the plain mean of the 3 parts, computed by this importer.
// MultiKernelBench evaluates LLM kernel generation on 285 deep-learning tasks across CUDA, AscendC and Pallas.
// Table 4 Pass@1 (7 rows) is the headline, with Pass@5 mean and platform pass rates attached in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.17773v1';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'multikernelbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.17773',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.17773 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3-235B': 'qwen3-235b-a22b',
  },
  headline: 'Table 4 reports Pass@1 separately for CUDA, AscendC and Pallas (285 tasks each) without an overall percentage, so this is the plain mean of the three platform Pass@1 percentages, with Pass@5 in stats.',
  parts: {
    cudaPass: { name: 'CUDA Pass@1', unit: '%', better: 'higher' },
    ascendcPass: { name: 'AscendC Pass@1', unit: '%', better: 'higher' },
    pallasPass: { name: 'Pallas Pass@1', unit: '%', better: 'higher' },
  },
  stats: {
    cudaComp5: { name: 'CUDA Comp@5', unit: '%', better: 'higher' },
    cudaPass5: { name: 'CUDA Pass@5', unit: '%', better: 'higher' },
    cudaSu1At5: { name: 'CUDA SU1@5', unit: '%', better: 'higher' },
    ascendcComp5: { name: 'AscendC Comp@5', unit: '%', better: 'higher' },
    ascendcPass5: { name: 'AscendC Pass@5', unit: '%', better: 'higher' },
    ascendcSu1At5: { name: 'AscendC SU1@5', unit: '%', better: 'higher' },
    pallasComp5: { name: 'Pallas Comp@5', unit: '%', better: 'higher' },
    pallasPass5: { name: 'Pallas Pass@5', unit: '%', better: 'higher' },
    pallasSu1At5: { name: 'Pallas SU1@5', unit: '%', better: 'higher' },
    totalPass5: { name: 'Total correct kernels Pass@5 (of 855)', unit: 'count', better: 'higher' },
    pass5Mean: { name: 'Mean Pass@5 (3 platforms)', unit: '%', better: 'higher' },
    cudaComp: { name: 'CUDA Comp@1', unit: '%', better: 'higher' },
    cudaSu1: { name: 'CUDA SU1@1', unit: '%', better: 'higher' },
    ascendcComp: { name: 'AscendC Comp@1', unit: '%', better: 'higher' },
    ascendcSu1: { name: 'AscendC SU1@1', unit: '%', better: 'higher' },
    pallasComp: { name: 'Pallas Comp@1', unit: '%', better: 'higher' },
    pallasSu1: { name: 'Pallas SU1@1', unit: '%', better: 'higher' },
    totalPass: { name: 'Total correct kernels Pass@1 (of 855)', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t3 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[3] === 'Time');
    if (!t3 || t3[0][2] !== 'Size') throw new Error('MultiKernelBench Table 3 missing');
    const gpt4oDate = t3?.find((r) => r[0] === 'GPT-4o')?.[3]?.trim();

    const tPass1 = ts.find((g) => g[0]?.[0] === 'Models' && g[1]?.[2] === 'Pass@1' && g[0]?.[10] === 'Total Pass (#)');
    const tPass5 = ts.find((g) => g[0]?.[0] === 'Models' && g[1]?.[2] === 'Pass@5' && g[0]?.[10] === 'Total Pass (#)');
    if (!tPass1) throw new Error('MultiKernelBench Table 4 (Pass@1) not found');

    const pass5Map = new Map<string, number>();
    if (tPass5) {
      for (const r of tPass5.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const c = num(r[2]);
        const a = num(r[5]);
        const p = num(r[8]);
        if (raw && c !== undefined && a !== undefined && p !== undefined) {
          pass5Map.set(raw, r2((c + a + p) / 3));
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tPass1.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      let model = raw;
      let setting: string | undefined;
      if (model === 'GPT-4o' && gpt4oDate === '2024-11-20') model = 'GPT-4o-2024-11-20';
      if (model === 'Qwen3-235B (think)') { model = 'Qwen3-235B'; setting = 'Thinking'; }
      else if (model === 'Qwen3-235B') { setting = 'Non-thinking'; }
      const cudaPass = num(r[2]);
      const ascendcPass = num(r[5]);
      const pallasPass = num(r[8]);
      if (cudaPass === undefined || ascendcPass === undefined || pallasPass === undefined) continue;
      const metrics: Record<string, number> = { cudaPass, ascendcPass, pallasPass };
      const extras: [string, number][] = [
        ['cudaComp', 1], ['cudaSu1', 3],
        ['ascendcComp', 4], ['ascendcSu1', 6],
        ['pallasComp', 7], ['pallasSu1', 9],
        ['totalPass', 10],
      ];
      for (const [k, i] of extras) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      const p5 = pass5Map.get(raw);
      const sampling = tPass5?.find(row => row[0] === raw);
      if (p5 !== undefined && sampling) {
        metrics.pass5Mean = p5;
        const columns = ['cudaComp5', 'cudaPass5', 'cudaSu1At5', 'ascendcComp5', 'ascendcPass5', 'ascendcSu1At5',
          'pallasComp5', 'pallasPass5', 'pallasSu1At5', 'totalPass5'];
        columns.forEach((key, i) => {
          const value = num(sampling[i + 1]);
          if (value === undefined) throw new Error('Missing Table 4b value for ' + raw);
          metrics[key] = value;
        });
      }
      // Table 3 names the 32B checkpoint Qwen2.5-Coder. Keep the two Qwen3 modes separate.
      const size = t3.find(row => row[0] === (raw === 'Qwen2.5-Coder-32B' ? 'Qwen2.5-Coder' : raw))?.[2];
      if (!size || (size !== '-' && !/^\d+B$/.test(size))) throw new Error('Unexpected Table 3 size for ' + raw);
      rows.push({
        model,
        ...(size !== '-' ? { params: Number(size.slice(0, -1)) } : {}),
        ...(setting ? { setting } : {}),
        score: r2((cudaPass + ascendcPass + pallasPass) / 3),
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
