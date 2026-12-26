import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.317.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.11005';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^GPT-o1$/i.test(s)) return 'o1-preview';
  if (/^GPT-4o$/i.test(s)) return 'gpt-4o-2024-05-13';
  if (/^GPT-4$/i.test(s)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT-3\.5-turbo$/i.test(s)) return 'gpt-3.5-turbo-1106';
  if (/^Claude-3\.5-Sonnet$/i.test(s)) return guardSnapshot(s);
  if (/^Phi-3-Medium-Instruct$/i.test(s)) return 'Phi-3-medium-128k-instruct';
  if (/^Phi-3-Small-Instruct$/i.test(s)) return 'Phi-3-small-128k-instruct';
  if (/^Phi-3-Mini-Instruct$/i.test(s)) return 'Phi-3-mini-128k-instruct';
  return guardSnapshot(s);
}

export default {
  benchmark: 'redial-dialect',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ReDial (ACL 2025, Table 2), licensed under CC BY 4.0.',
  parts: {
    allStdEng: { name: 'All (Standardized English)', group: 'Overall Dialect', unit: '%', better: 'higher' },
    algoStdEng: { name: 'Algorithm (SE)', group: 'Task (SE)', unit: '%', better: 'higher' },
    algoAave: { name: 'Algorithm (AAVE)', group: 'Task (AAVE)', unit: '%', better: 'higher' },
    logicStdEng: { name: 'Logic (SE)', group: 'Task (SE)', unit: '%', better: 'higher' },
    logicAave: { name: 'Logic (AAVE)', group: 'Task (AAVE)', unit: '%', better: 'higher' },
    mathStdEng: { name: 'Math (SE)', group: 'Task (SE)', unit: '%', better: 'higher' },
    mathAave: { name: 'Math (AAVE)', group: 'Task (AAVE)', unit: '%', better: 'higher' },
    integratedStdEng: { name: 'Integrated (SE)', group: 'Task (SE)', unit: '%', better: 'higher' },
    integratedAave: { name: 'Integrated (AAVE)', group: 'Task (AAVE)', unit: '%', better: 'higher' },
  },
  stats: {
    dialectGap: {
      name: 'AAVE minus SE pass rate delta',
      unit: '%',
      better: 'higher',
      note: 'Difference between AAVE and Standardized English pass rates in percentage points. Closer to zero is better.',
    },
  },
  headline:
    'Overall AAVE pass rate (%) from Table 2 of the ReDial paper (ACL 2025), scaled from 0 to 1 fractions to percentages across Direct and CoT prompting settings, with Standardized English and per-task pass rates in parts and the AAVE minus SE gap in stats. Higher is better.',
  aliases: {
    'o1-preview': 'o1-preview',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Phi-3-medium-128k-instruct': 'phi-3-medium-128k-instruct',
    'Phi-3-mini-128k-instruct': 'phi-3-mini-128k-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Algorithm\s+Logic\s+Math\s+Integrated\s+All/i, /Table 2:/i, 5000);
    const lines = sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];

    const pct = (v: number) => round(v * 100, 1);
    const parseNums = (s: string) =>
      s
        .trim()
        .split(/\s+/)
        .map((t) => Number(t.replace(/^−/, '-')))
        .filter((v) => Number.isFinite(v));

    // Table 2 places model names on the line between Direct and CoT rows (except GPT-o1 which is inline).
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const inline = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(Direct|CoT)\s+(.+)$/);
      if (inline) {
        const nums = parseNums(inline[3]);
        if (nums.length === 11) {
          rows.push(buildRow(mapModel(inline[1]), inline[2], nums, pct));
        }
        continue;
      }
      const modeOnly = line.match(/^\s+(Direct|CoT)\s+(.+)$/);
      if (!modeOnly) continue;
      const mode = modeOnly[1];
      const nums = parseNums(modeOnly[2]);
      if (nums.length !== 11) continue;
      const neighbor = mode === 'Direct' ? lines[i + 1] : lines[i - 1];
      const nameMatch = neighbor?.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s*$/);
      if (!nameMatch) throw new Error(`redial-dialect: missing model label near "${line.trim()}"`);
      rows.push(buildRow(mapModel(nameMatch[1]), mode, nums, pct));
    }

    if (rows.length !== 25) throw new Error(`redial-dialect: expected 25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;

function buildRow(
  model: string,
  setting: string,
  nums: number[],
  pct: (v: number) => number,
): LeaderboardRow {
  const [algoSe, algoAave, logicSe, logicAave, mathSe, mathAave, intSe, intAave, allSe, allAave, delta] = nums;
  return {
    model,
    setting,
    score: pct(allAave),
    metrics: {
      allStdEng: pct(allSe),
      algoStdEng: pct(algoSe),
      algoAave: pct(algoAave),
      logicStdEng: pct(logicSe),
      logicAave: pct(logicAave),
      mathStdEng: pct(mathSe),
      mathAave: pct(mathAave),
      integratedStdEng: pct(intSe),
      integratedAave: pct(intAave),
      dialectGap: pct(delta),
    },
  };
}
