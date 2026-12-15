import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.141.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.naacl-long.141/';

export default {
  benchmark: 'neocoder',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from NeoCoder (ACL Anthology 2025.naacl-long.141, Tables 3 and 5), licensed under CC BY 4.0.',
  parts: {
    state0: { name: 'NeoGauge State 0', group: 'State', unit: '%', better: 'higher' },
    state1: { name: 'NeoGauge State 1', group: 'State', unit: '%', better: 'higher' },
    state2: { name: 'NeoGauge State 2', group: 'State', unit: '%', better: 'higher' },
    state3: { name: 'NeoGauge State 3', group: 'State', unit: '%', better: 'higher' },
    state4: { name: 'NeoGauge State 4', group: 'State', unit: '%', better: 'higher' },
    state5: { name: 'NeoGauge State 5', group: 'State', unit: '%', better: 'higher' },
  },
  stats: {
    meanConvergent: { name: 'Mean Convergent Creativity', unit: '%', better: 'higher' },
    meanDivergent: { name: 'Mean Divergent Creativity', unit: '%', better: 'higher' },
  },
  headline:
    'Cumulative NeoGauge score summed across denial-prompting states t=0 to t=5 from Tables 3 and 5 of the NeoCoder paper (NAACL 2025), with per-state NeoGauge (%) in parts and mean convergent and divergent creativity (%) in stats. Higher is better. Multi-model comparisons in Figure 4 are plot-only, so this board records the numeric tables published for GPT-4 (gpt-4-1106-preview, footnote 1), CodeGemma-7B, and undated GPT-3.5 (guarded).',
  aliases: {
    'GPT-4 (1106-preview)': 'gpt-4-turbo-nov-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3 = sliceBetween(text, /Constraint\s+Convergent\s+Divergent/i, /Table 3:\s*GPT-4 creativity evaluation/i, 2000);
    const t5 = sliceBetween(text, /Strategy\s+State\s+∆Convergent/i, /Table 5:\s*Creativity difference/i, 5000);

    // Parse Table 3 (GPT-4, gpt-4-1106-preview)
    const gpt4Rows: Array<{ state: number; conv: number; div: number; ng: number }> = [];
    const t3Re = /^\s*([0-5])\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/;
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(t3Re);
      if (!m) continue;
      gpt4Rows.push({
        state: Number(m[1]),
        conv: Number(m[4]),
        div: Number(m[5]),
        ng: Number(m[6]),
      });
    }
    if (gpt4Rows.length !== 6) {
      throw new Error(`neocoder: expected 6 states in Table 3, got ${gpt4Rows.length}`);
    }

    const rows: LeaderboardRow[] = [
      {
        model: 'GPT-4 (1106-preview)',
        setting: 'Direct',
        score: round(gpt4Rows.reduce((a, r) => a + r.ng, 0), 2),
        metrics: {
          state0: gpt4Rows[0].ng,
          state1: gpt4Rows[1].ng,
          state2: gpt4Rows[2].ng,
          state3: gpt4Rows[3].ng,
          state4: gpt4Rows[4].ng,
          state5: gpt4Rows[5].ng,
          meanConvergent: round(gpt4Rows.reduce((a, r) => a + r.conv, 0) / 6, 2),
          meanDivergent: round(gpt4Rows.reduce((a, r) => a + r.div, 0) / 6, 2),
        },
      },
    ];

    // Parse Table 5: 4 strategy blocks (MCTS on CodeGemma-7B; Self-Correction, Planning, Sampling on GPT-3.5)
    interface T5Entry {
      state: number;
      convOld: number;
      convNew: number;
      divOld: number;
      divNew: number;
      ngOld: number;
      ngNew: number;
    }
    const t5Entries: T5Entry[] = [];
    const t5Re =
      /([0-5])\s+-?\d+\.\d+\((\d+\.\d+)→(\d+\.\d+)\)\s+-?\d+\.\d+\((\d+\.\d+)→(\d+\.\d+)\)\s+-?\d+\.\d+\((\d+\.\d+)→(\d+\.\d+)\)/;
    for (const line of t5.split(/\r?\n/)) {
      const m = line.match(t5Re);
      if (!m) continue;
      t5Entries.push({
        state: Number(m[1]),
        convOld: Number(m[2]),
        convNew: Number(m[3]),
        divOld: Number(m[4]),
        divNew: Number(m[5]),
        ngOld: Number(m[6]),
        ngNew: Number(m[7]),
      });
    }
    if (t5Entries.length !== 24) {
      throw new Error(`neocoder: expected 24 state rows in Table 5, got ${t5Entries.length}`);
    }

    const makeRow = (model: string, setting: string, block: T5Entry[], useNew: boolean): LeaderboardRow => {
      const ng = block.map((e) => (useNew ? e.ngNew : e.ngOld));
      const conv = block.map((e) => (useNew ? e.convNew : e.convOld));
      const div = block.map((e) => (useNew ? e.divNew : e.divOld));
      return {
        model,
        setting,
        score: round(ng.reduce((a, b) => a + b, 0), 2),
        metrics: {
          state0: ng[0],
          state1: ng[1],
          state2: ng[2],
          state3: ng[3],
          state4: ng[4],
          state5: ng[5],
          meanConvergent: round(conv.reduce((a, b) => a + b, 0) / 6, 2),
          meanDivergent: round(div.reduce((a, b) => a + b, 0) / 6, 2),
        },
      };
    };

    const mctsBlock = t5Entries.slice(0, 6);
    const selfCorrBlock = t5Entries.slice(6, 12);
    const planBlock = t5Entries.slice(12, 18);
    const sampleBlock = t5Entries.slice(18, 24);
    const gpt35 = guardSnapshot('GPT-3.5-Turbo');

    rows.push(
      makeRow('CodeGemma-7B', 'Direct', mctsBlock, false),
      makeRow('CodeGemma-7B', 'MCTS', mctsBlock, true),
      makeRow(gpt35, 'Direct', selfCorrBlock, false),
      makeRow(gpt35, 'Self-Correction', selfCorrBlock, true),
      makeRow(gpt35, 'Planning', planBlock, true),
      makeRow(gpt35, 'Sampling', sampleBlock, true),
    );

    return rows;
  },
} satisfies Leaderboard;
