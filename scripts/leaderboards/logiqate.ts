// LogiQAte evaluates logical reasoning under structure-preserving obfuscation across four tasks:
// Obfus FOL, Obfus Blood Relation (L1 and L2), Obfus Number Series, and Obfus Direction Sense.
// Tables 1, 2, and 3 report base and obfuscated exact-match accuracy and average relative
// degradation for 10 models across Zero-shot, Few-shot, and Chain-of-Thought prompting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.95.pdf';

interface TableSpec {
  startRe: RegExp;
  endRe: RegExp;
  models: { name: string; settingPrefix?: string }[];
}

const TABLES: TableSpec[] = [
  {
    startRe: /Task & Question Variant\s+GPT-5\s+o4-mini/,
    endRe: /Table 1:\s*Performance degradation/,
    models: [
      { name: 'GPT-5' },
      { name: 'o4-mini' },
      { name: 'QwQ-32B' },
      { name: 'Claude 3.7 Sonnet', settingPrefix: 'no reasoning, ' },
    ],
  },
  {
    startRe: /Task & Question Variant\s+GPT-4o\s+Gemini 2\.5 Pro/,
    endRe: /Table 2:\s*Performance degradation/,
    models: [
      { name: guardSnapshot('GPT-4o') },
      { name: guardSnapshot('Gemini 2.5 Pro') },
    ],
  },
  {
    startRe: /Task & Question Variant\s+GPT-4o-mini\s+Llama-4-Maverick-17B/,
    endRe: /Table 3:\s*Performance degradation/,
    models: [
      { name: guardSnapshot('GPT-4o-mini') },
      { name: 'Llama-4-Maverick-17B' },
      { name: 'Gemma-3-27B-IT' },
      { name: 'Claude-4.5-Haiku' },
    ],
  },
];

const PROMPT_SETTINGS = ['Zero-shot', 'Few-shot', 'CoT'] as const;

function extractNums(line: string, expected: number): number[] {
  const matches = line.match(/-?\d+\.\d+%?/g) ?? [];
  const nums = matches.map((t) => Number(t.replace(/%$/, '')));
  if (nums.length !== expected) {
    throw new Error(`LogiQAte: expected ${expected} numbers on line "${line.trim()}", got ${nums.length}`);
  }
  return nums;
}

function parseLogiTable(section: string, spec: TableSpec): LeaderboardRow[] {
  const nCols = spec.models.length * 3;
  const lines = section.split(/\r?\n/);

  const baseRows: number[][] = [];
  const obfusRows: number[][] = [];
  let obfusBloodL1: number[] | undefined;
  let obfusBloodL2: number[] | undefined;
  let degradationRow: number[] | undefined;

  for (const line of lines) {
    if (/^\s*Base\s+/.test(line)) baseRows.push(extractNums(line, nCols));
    else if (/^\s*Obfuscation\s+L1\s+/.test(line)) obfusBloodL1 = extractNums(line, nCols);
    else if (/^\s*Obfuscation\s+L2\s+/.test(line)) obfusBloodL2 = extractNums(line, nCols);
    else if (/^\s*Obfuscation\s+/.test(line)) obfusRows.push(extractNums(line, nCols));
    else if (/Average Performance Degradation/.test(line)) degradationRow = extractNums(line, nCols);
  }

  if (baseRows.length !== 4 || obfusRows.length !== 3 || !obfusBloodL1 || !obfusBloodL2 || !degradationRow) {
    throw new Error(
      `LogiQAte: incomplete rows (base=${baseRows.length}, obfus=${obfusRows.length}, l1=${!!obfusBloodL1}, l2=${!!obfusBloodL2}, deg=${!!degradationRow})`,
    );
  }

  const [obfusFol, obfusNumber, obfusDirection] = obfusRows;
  const rows: LeaderboardRow[] = [];

  for (let mIdx = 0; mIdx < spec.models.length; mIdx++) {
    const mSpec = spec.models[mIdx];
    for (let sIdx = 0; sIdx < 3; sIdx++) {
      const col = mIdx * 3 + sIdx;
      const fol = round(obfusFol[col] * 100, 2);
      const bloodL1 = round(obfusBloodL1[col] * 100, 2);
      const bloodL2 = round(obfusBloodL2[col] * 100, 2);
      const num = round(obfusNumber[col] * 100, 2);
      const dir = round(obfusDirection[col] * 100, 2);
      const bloodMean = (bloodL1 + bloodL2) / 2;
      const score = round((fol + bloodMean + num + dir) / 4, 2);
      const baseMean = round(((baseRows[0][col] + baseRows[1][col] + baseRows[2][col] + baseRows[3][col]) / 4) * 100, 2);
      const degradation = round(degradationRow[col], 2);

      rows.push({
        model: mSpec.name,
        setting: `${mSpec.settingPrefix ?? ''}${PROMPT_SETTINGS[sIdx]}`,
        score,
        metrics: {
          obfusFol: fol,
          obfusBloodL1: bloodL1,
          obfusBloodL2: bloodL2,
          obfusNumber: num,
          obfusDirection: dir,
          baseMean,
          degradation,
        },
      });
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'logiqate',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.95/',
  feed: FEED,
  terms: 'Tables 1, 2, and 3 from the LogiQAte EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean exact-match accuracy across the four obfuscated LogiQAte tasks, averaging Blood Relation L1 and L2.',
  parts: {
    obfusFol: { name: 'Obfus FOL', unit: '%', better: 'higher' },
    obfusBloodL1: { name: 'Obfus Blood Relation L1', unit: '%', better: 'higher' },
    obfusBloodL2: { name: 'Obfus Blood Relation L2', unit: '%', better: 'higher' },
    obfusNumber: { name: 'Obfus Number Series', unit: '%', better: 'higher' },
    obfusDirection: { name: 'Obfus Direction Sense', unit: '%', better: 'higher' },
  },
  stats: {
    baseMean: { name: 'Base accuracy mean', unit: '%', better: 'higher', note: 'Unweighted mean exact-match accuracy on the four unobfuscated base tasks.' },
    degradation: { name: 'Relative performance change', unit: '%', better: 'higher', note: 'Average relative percentage change from base to obfuscated accuracy across the four tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const rows: LeaderboardRow[] = [];
    for (const spec of TABLES) {
      const section = sliceBetween(text, spec.startRe, spec.endRe, 3500);
      rows.push(...parseLogiTable(section, spec));
    }
    if (rows.length < 30) throw new Error(`LogiQAte: expected 30 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
