import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.01868';

const board: Leaderboard = {
  benchmark: 'dermobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2601.01868)',
  headline: 'Mean clinical accuracy (%) across Morphology, In-Distribution Diagnosis, Out-of-Distribution Diagnosis, and Reasoning on DermoBench (Table 3)',
  parts: {
    morphAvg: { name: 'Morphology Avg (T1)', group: 'Core Dimensions', unit: '%', better: 'higher' },
    diagIdAvg: { name: 'ID Diagnosis Avg (T2)', group: 'Core Dimensions', unit: '%', better: 'higher' },
    diagOodAvg: { name: 'OOD Diagnosis Avg (T2)', group: 'Core Dimensions', unit: '%', better: 'higher' },
    reasonAvg: { name: 'Reasoning Avg (T3)', group: 'Core Dimensions', unit: '%', better: 'higher' },
    fairness: { name: 'Skin-Type Fairness (T4)', group: 'Fairness', unit: '%', better: 'higher' },
    t1Desc: { name: 'T1.1 Detailed Description', group: 'Morphology', unit: '%', better: 'higher' },
    t1Struct: { name: 'T1.2 Structured Morphology', group: 'Morphology', unit: '%', better: 'higher' },
    t1D7pt: { name: 'T1.3 Dermoscopic MCQA', group: 'Morphology', unit: '%', better: 'higher' },
    t1SkinCon: { name: 'T1.4 SkinCon MCQA', group: 'Morphology', unit: '%', better: 'higher' },
    t2FourCls: { name: 'T2.1 4-Way Diagnosis', group: 'ID Diagnosis', unit: '%', better: 'higher' },
    t2TwentyFiveCls: { name: 'T2.2 25-Way Diagnosis', group: 'ID Diagnosis', unit: '%', better: 'higher' },
    t2Hier: { name: 'T2.3 Hierarchical Diagnosis', group: 'ID Diagnosis', unit: '%', better: 'higher' },
    t3Cot: { name: 'T3.1 CoT Reasoning', group: 'Reasoning', unit: '%', better: 'higher' },
    t3MorphCot: { name: 'T3.2 Morph-Grounded CoT', group: 'Reasoning', unit: '%', better: 'higher' },
  },
  aliases: {
    'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
    'GLM-4.5V': 'glm-4-5v',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'QVQ-72B-Preview': 'qvq-72b-preview',
    'Llama-3.2-90B': 'llama-3-2-90b',
    'Llama-3.2-11B': 'llama-3-2-11b',
    'Nemotron-Nano': 'nemotron-nano-12b-v2-vl',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 3:/i.test(t.caption) && /DermoBench/i.test(t.caption));
    if (!tbl) throw new Error('DermoBench Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Model|General Purpose|Medical\/Dermatology|Human\b)/i.test(raw) || isRefRow(raw)) continue;
      const morphAvg = firstNum(r[6]);
      const diagIdAvg = firstNum(r[10]);
      const diagOodAvg = firstNum(r[15]);
      const reasonAvg = firstNum(r[18]);
      const fairness = firstNum(r[19]);
      if (morphAvg === undefined || diagIdAvg === undefined || diagOodAvg === undefined || reasonAvg === undefined) continue;

      let model = guardSnapshot(raw);
      let setting: string | undefined;
      if (/^Claude-Sonnet-4\.5-Thinking$/i.test(raw)) {
        model = 'Claude-Sonnet-4.5';
        setting = 'thinking';
      } else if (/^Qwen3-VL-8B\s*\(Base\)$/i.test(raw)) {
        // Section 5.1 explicitly identifies the DermoGPT base model as Qwen3-VL-8B-Instruct
        model = 'Qwen3-VL-8B-Instruct';
      }

      const metrics: Record<string, number> = {
        morphAvg,
        diagIdAvg,
        diagOodAvg,
        reasonAvg,
      };
      if (fairness !== undefined) metrics.fairness = fairness;
      const extra: Array<[string, number]> = [
        ['t1Desc', 2],
        ['t1Struct', 3],
        ['t1D7pt', 4],
        ['t1SkinCon', 5],
        ['t2FourCls', 7],
        ['t2TwentyFiveCls', 8],
        ['t2Hier', 9],
        ['t3Cot', 16],
        ['t3MorphCot', 17],
      ];
      for (const [k, idx] of extra) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((morphAvg + diagIdAvg + diagOodAvg + reasonAvg) / 4, 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
