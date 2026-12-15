import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1000.pdf';

// Guard undated multi-snapshot APIs (GPT-4o, DeepSeek-R1) and Qwen3-235B (Apr-2025 vs Jul-2025 -2507 unspecified).
const MODEL_MAP: Record<string, string> = {
  'Gemini-3.0-Pro': 'Gemini 3 Pro',
  'Qwen3-235B': 'Qwen3-235B (version unspecified)',
  'Llava-Med': 'LLaVA-Med',
};

const board: Leaderboard = {
  benchmark: 'rada-benchplat',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.09529',
  feed: FEED,
  terms: 'Tables 2 and 4 from the RadA-BenchPlat EMNLP 2026 paper (2026.emnlp-main.1000, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean (%) of the three primary real-world automatic task metrics across 165 radiology cases in Table 4 (Organ and Anomaly Joint Grounding Dice, Diagnosis with Grounding Clues Accuracy, and Standard Report Generation RaTE Score, converted from 0 to 1), with per-task metrics in parts and Jaccard, RadGraph F1, ratings, and Table 2 synthetic task completion in stats.',
  parts: {
    oagDice: { name: 'Organ and Anomaly Grounding Dice', group: 'Task', unit: '%' },
    dgcAccuracy: { name: 'Diagnosis with Grounding Clues Accuracy', group: 'Task', unit: '%' },
    srgRateScore: { name: 'Standard Report Generation RaTE Score', group: 'Task', unit: '%' },
  },
  stats: {
    oagJaccard: { name: 'Organ and Anomaly Grounding Jaccard', unit: '%', better: 'higher' },
    dgcJaccard: { name: 'Diagnosis with Grounding Clues Jaccard', unit: '%', better: 'higher' },
    srgRadgraphF1: { name: 'Standard Report Generation RadGraph F1', unit: '%', better: 'higher' },
    humanRatingMean: { name: 'Mean Radiologist Human Rating (1 to 5)', unit: 'rating', better: 'higher' },
    llmRatingMean: { name: 'Mean LLM Judge Rating (1 to 5)', unit: 'rating', better: 'higher' },
    syntheticCompletion: { name: 'Synthetic Layer Mean Task Completion (Table 2)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 2: Synthetic task completion rates across Regular, Medium, High (optional stats for overlapping models).
    const t2 = sliceBetween(
      text,
      /Table 2:\s*Task completion rates of recent LLMs/,
      /tasks and 0\.327 on high-difficulty/i,
      2000,
    );
    const synMap = new Map<string, number>();
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(/(DeepSeek-R1|Qwen3-235B|Claude-Sonnet-4\.5|Gemini-3\.0-Pro|GPT-5\.2-Chat)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)/);
      if (!m) continue;
      const meanPct = round(((Number(m[2]) + Number(m[3]) + Number(m[4])) / 3) * 100, 2);
      synMap.set(m[1], meanPct);
    }

    // Table 4: Real-world evaluation across 165 cases (16 systems).
    const t4 = sliceBetween(
      text,
      /Table 4:\s*Real-world evaluation across 165 cases/,
      /Table 5:\s*Comparison between the current per-metric/i,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9][A-Za-z0-9.\- ]+?)\s*\([^)]+\)\s+((?:\d+\.\d+\s+){11}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 12) continue;
      const [
        oagDice, oagJac, oagLlm, oagHum,
        dgcAcc, dgcJac, dgcLlm, dgcHum,
        srgRgF1, srgRate, srgLlm, srgHum,
      ] = nums;
      const oagDicePct = round(oagDice * 100, 1);
      const dgcAccPct = round(dgcAcc * 100, 1);
      const srgRatePct = round(srgRate * 100, 1);
      const headlineScore = round((oagDicePct + dgcAccPct + srgRatePct) / 3, 2);
      const metrics: Record<string, number> = {
        oagDice: oagDicePct,
        dgcAccuracy: dgcAccPct,
        srgRateScore: srgRatePct,
        oagJaccard: round(oagJac * 100, 1),
        dgcJaccard: round(dgcJac * 100, 1),
        srgRadgraphF1: round(srgRgF1 * 100, 1),
        humanRatingMean: round((oagHum + dgcHum + srgHum) / 3, 3),
        llmRatingMean: round((oagLlm + dgcLlm + srgLlm) / 3, 3),
      };
      const syn = synMap.get(rawName);
      if (syn !== undefined) metrics.syntheticCompletion = syn;
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: headlineScore,
        metrics,
      });
    }
    if (rows.length !== 16) throw new Error(`rada-benchplat: expected 16 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
