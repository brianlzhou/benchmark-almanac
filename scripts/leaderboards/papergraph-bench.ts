// PaperGraph-Bench evaluates multi-turn scientific paper reading over 12 human-audited research papers represented as
// evidence-grounded state graphs. Table 6 reports Knowledge Component Coverage (%), Macro Full completion (%),
// Challenge Failure rates (%), Hallucination-turn ratio (%), Turns, and Chars/Turn; Table 7 reports repair outcomes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  parsePdfRows,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.804.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Claude-Haiku-4\.5$/i.test(s)) return 'Claude Haiku 4.5';
  if (/^Gemini-3-Flash$/i.test(s)) return 'Gemini 3 Flash';
  if (/^Doubao-2-Pro$/i.test(s)) return 'Doubao-Seed-2.0-Pro';
  if (/^Doubao-2-Mini$/i.test(s)) return 'Doubao-Seed-2.0-Mini';
  if (/^Kimi-K2\.5$/i.test(s)) return 'Kimi K2.5';
  if (/^GLM-4\.5v$/i.test(s)) return 'GLM-4.5V';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'papergraph-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.804/',
  feed: FEED,
  terms: 'Tables 6, 7, and 10 from the PaperGraph-Bench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 6 reports multiple trajectory metrics with no single composite score, so the headline uses one-shot Knowledge Component Coverage (KC Cov. %), the primary coverage metric.',
  stats: {
    macroFull: {
      name: 'One-shot macro completion',
      unit: '%',
      better: 'higher',
      note: 'Share of macro questions answered with all target knowledge components in one turn.',
    },
    challengeFail: {
      name: 'Challenge failure rate',
      unit: '%',
      better: 'lower',
      note: 'Share of challenge turns where the model accepts a misleading premise or relation.',
    },
    textChallengeFail: {
      name: 'Text challenge failure rate',
      unit: '%',
      better: 'lower',
    },
    multimodalChallengeFail: {
      name: 'Multimodal challenge failure rate',
      unit: '%',
      better: 'lower',
    },
    hallucinationRate: {
      name: 'Hallucination-turn ratio',
      unit: '%',
      better: 'lower',
      note: 'Share of dialogue turns producing at least one hallucination event.',
    },
    turns: {
      name: 'Average turns per paper',
      unit: 'count',
    },
    charsPerTurn: {
      name: 'Average response length (chars)',
      unit: 'count',
    },
    detailRepairSuccess: {
      name: 'Detail repair success',
      unit: '%',
      better: 'higher',
    },
    detailRepairRounds: {
      name: 'Detail repair rounds',
      unit: 'count',
      better: 'lower',
    },
    hallucinationRepairSuccess: {
      name: 'Hallucination repair success',
      unit: '%',
      better: 'higher',
    },
    hallucinationRepairRounds: {
      name: 'Hallucination repair rounds',
      unit: 'count',
      better: 'lower',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec6 = sliceBetween(
      text,
      /Knowledge Coverage\s+Challenge Robustness\s+Hallucination\s+Cost/,
      /Table 6:\s*Main evaluation results\./,
      5000,
    );
    const sec7 = sliceBetween(
      text,
      /Detail Repair\s+Hallucination Repair/,
      /Table 7:\s*Repair-task results\./,
      4000,
    );

    const repairByModel = new Map<string, Record<string, number>>();
    for (const rawLine of sec7.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      repairByModel.set(mapModel(m[1]), {
        detailRepairSuccess: Number(m[2]),
        detailRepairRounds: Number(m[3]),
        hallucinationRepairSuccess: Number(m[4]),
        hallucinationRepairRounds: Number(m[5]),
      });
    }

    const parsed6 = parsePdfRows(sec6, { minNums: 8, maxNums: 8 });
    const rows: LeaderboardRow[] = parsed6.map((r) => {
      const model = mapModel(r.label);
      const [kcCov, macroFull, challengeFail, textChallengeFail, multimodalChallengeFail, hallucinationRate, turns, charsPerTurn] = r.nums;
      return {
        model,
        score: kcCov,
        metrics: {
          macroFull,
          challengeFail,
          textChallengeFail,
          multimodalChallengeFail,
          hallucinationRate,
          turns,
          charsPerTurn,
          ...(repairByModel.get(model) ?? {}),
        },
      };
    });
    if (rows.length < 10) throw new Error(`papergraph-bench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
