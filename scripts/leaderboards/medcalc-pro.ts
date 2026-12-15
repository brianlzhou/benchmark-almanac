// MedCalc-Pro evaluates clinical calculation agents across 2,268 real-world patient cases covering
// 77 medical calculators across single-, multi-, and nested-calculator settings with fuzzy queries.
// Table 2 compares MeNTi, MedRaC, ReAct, the paper's proposed agent framework, and Codex (GPT-5.4-mini).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1512.pdf';

const board: Leaderboard = {
  benchmark: 'medcalc-pro',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1512/',
  feed: FEED,
  terms: 'Table 2 from the MedCalc-Pro EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean calculation score accuracy across single-calculator, multi-calculator, and nested-calculator (parent) settings.',
  harnesses: 'system',
  parts: {
    singleScore: { name: 'Single-Calculator', unit: '%', better: 'higher' },
    multiScore: { name: 'Multi-Calculator', unit: '%', better: 'higher' },
    nestedPar: { name: 'Nested-Calculator', unit: '%', better: 'higher' },
  },
  stats: {
    singleTF1: { name: 'Single-Calculator tool F1', unit: '%', better: 'higher' },
    singleExt: { name: 'Single-Calculator extraction', unit: '%', better: 'higher' },
    multiTF1: { name: 'Multi-Calculator tool F1', unit: '%', better: 'higher' },
    multiExt: { name: 'Multi-Calculator extraction', unit: '%', better: 'higher' },
    nestedTF1: { name: 'Nested-Calculator tool F1', unit: '%', better: 'higher' },
    nestedDep: { name: 'Nested-Calculator dependency detection', unit: '%', better: 'higher' },
    nestedExt: { name: 'Nested-Calculator extraction', unit: '%', better: 'higher' },
    nestedSub: { name: 'Nested-Calculator sub-calculator score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Single-Calculator\s+Multi-Calculator\s+Nested-Calculator/,
      /Table 2:\s*Main results on the single-calculator/,
      5000,
    );

    // Table 2 has 4 blocks of 6 models (MeNTi, MedRaC, ReAct, MedCalc-Pro Agent) plus Codex (GPT-5.4-mini) and Human
    const blockNames = ['MeNTi', 'MedRaC', 'ReAct', 'MedCalc-Pro Agent'];
    const parsedRows: { rawModel: string; nums: number[] }[] = [];

    for (const line of section.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:MeNTi|MedRaC|ReAct|Ours|Others)(?:\s*\([^)]*\))?\s+)?([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s*){11})$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (/^Human$/i.test(rawModel)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length === 11) parsedRows.push({ rawModel, nums });
    }

    if (parsedRows.length !== 25) {
      throw new Error(`MedCalc-Pro: expected 25 non-human rows in Table 2, got ${parsedRows.length}`);
    }

    const rows: LeaderboardRow[] = parsedRows.map(({ rawModel, nums }, idx) => {
      const [singleTF1, singleExt, singleScore, multiTF1, multiExt, multiScore, nestedTF1, nestedDep, nestedExt, nestedPar, nestedSub] = nums;
      const score = round((singleScore + multiScore + nestedPar) / 3, 2);

      let model: string;
      let harness: string;
      if (idx < 24) {
        model = guardSnapshot(rawModel);
        harness = blockNames[Math.floor(idx / 6)];
      } else {
        // Section 4.1 explicitly states Codex uses GPT-5.4-mini
        model = 'GPT-5.4-mini';
        harness = 'Codex';
      }

      return {
        model,
        harness,
        score,
        metrics: {
          singleScore: round(singleScore, 2),
          multiScore: round(multiScore, 2),
          nestedPar: round(nestedPar, 2),
          singleTF1: round(singleTF1, 2),
          singleExt: round(singleExt, 2),
          multiTF1: round(multiTF1, 2),
          multiExt: round(multiExt, 2),
          nestedTF1: round(nestedTF1, 2),
          nestedDep: round(nestedDep, 2),
          nestedExt: round(nestedExt, 2),
          nestedSub: round(nestedSub, 2),
        },
      };
    });

    return rows;
  },
};

export default board;
