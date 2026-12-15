// ShijingLLMTrans evaluates zero-shot literary translation of all 160 Feng poems from the Shijing into English and German.
// Table 4 reports Overall, Accuracy, and Literariness scores in [0, 1] for 7 LLMs across both target languages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.542.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^ERNIE-4\.5$/i.test(s)) return 'ERNIE 4.5';
  if (/^Spark-4\.0$/i.test(s)) return 'Spark 4.0';
  if (/^DeepSeek-3\.1$/i.test(s)) return 'DeepSeek-V3.1';
  if (/^LLaMA-3\.1-8B$/i.test(s)) return 'Llama-3.1-8B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'shijingllmtrans',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.542/',
  feed: FEED,
  terms: 'Table 4 from the ShijingLLMTrans Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 4 reports English and German Overall translation scores separately in [0, 1], so the headline is their unweighted mean.',
  parts: {
    english: { name: 'English Overall', unit: 'score' },
    german: { name: 'German Overall', unit: 'score' },
  },
  stats: {
    englishAccuracy: { name: 'English accuracy', unit: 'score', better: 'higher' },
    englishLiterariness: { name: 'English literariness', unit: 'score', better: 'higher' },
    germanAccuracy: { name: 'German accuracy', unit: 'score', better: 'higher' },
    germanLiterariness: { name: 'German literariness', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /English\s+German\s*\n\s*Model\s+Overall\s+Accuracy\s+Literariness/,
      /Table 4:\s*System-level evaluation results/,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+\.\d+)\s*\(\d+\.\d+\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\(\d+\.\d+\)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const model = mapModel(m[1]);
      const [enOvl, enAcc, enLit, deOvl, deAcc, deLit] = m.slice(2).map(Number);
      rows.push({
        model,
        score: round((enOvl + deOvl) / 2, 4),
        metrics: {
          english: enOvl,
          german: deOvl,
          englishAccuracy: enAcc,
          englishLiterariness: enLit,
          germanAccuracy: deAcc,
          germanLiterariness: deLit,
        },
      });
    }
    if (rows.length < 7) throw new Error(`shijingllmtrans: expected 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
