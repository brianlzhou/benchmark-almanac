import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.207.pdf';

const MODELS = [
  'Qwen3-1.7B',
  'Qwen3-14B',
  'Qwen3-32B',
  'DS-r1-distill-Qwen',
  'DeepSeek-r1-0528',
  'GPT-5-mini (low)',
  'GPT-5-mini (high)',
  'GPT-4o-mini',
  'Llama-4-Scout',
  'Qwen2.5-72B',
] as const;

// In Tables 2, 3, 5, and 6, each mean has one decimal place followed directly by its std dev subscript (e.g. 38.9.7 or 40.74.2).
function extractOneDecimalMeans(str: string): number[] {
  const out: number[] = [];
  for (const tok of str.trim().split(/\s+/)) {
    const m = tok.match(/^(\d{1,2}\.\d)(?:\.\d+|\d+\.\d+)?$/);
    if (m) out.push(Number(m[1]));
  }
  return out;
}

function mapModel(raw: string): { model: string; setting?: string } {
  if (raw === 'DS-r1-distill-Qwen') return { model: 'DeepSeek-R1-Distill-Qwen-32B' };
  if (raw === 'DeepSeek-r1-0528') return { model: 'DeepSeek-R1-0528' };
  if (raw === 'GPT-5-mini (low)') return { model: 'GPT-5-mini', setting: 'low' };
  if (raw === 'GPT-5-mini (high)') return { model: 'GPT-5-mini', setting: 'high' };
  if (raw === 'Qwen2.5-72B') return { model: 'Qwen2.5-72B-Instruct' };
  return { model: guardSnapshot(raw) };
}

function parseRowsByModel(sec: string, expectedCols: number, hasSizeCol: boolean): Map<string, number[]> {
  const out = new Map<string, number[]>();
  const lines = sec.split(/\r?\n/);
  const modelRe = new RegExp(`^\\s*(?:BeDiscovER\\s+)?(${MODELS.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:\\s+(.*)|$)`);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(modelRe);
    if (!m) continue;
    const key = m[1];
    if (out.has(key)) continue;
    let tail = m[2];
    if (hasSizeCol) {
      tail = tail.replace(/^\s*(?:1\.7B|14B|32B|37\/671B|671B|17\/109B|109B|72B|Unknown|Unk\.)\s*/i, '');
    }
    let vals = extractOneDecimalMeans(tail);
    // Handle wrapped value lines (e.g., Qwen3-32B in Table 3)
    if (vals.length === 0) {
      for (let j = i + 1; j <= Math.min(i + 5, lines.length - 1); j++) {
        if (modelRe.test(lines[j])) break;
        const nextVals = extractOneDecimalMeans(lines[j]);
        if (nextVals.length === expectedCols) {
          vals = nextVals;
          break;
        }
      }
    }
    if (vals.length === expectedCols) out.set(key, vals);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'bediscover',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.207/',
  feed: FEED,
  terms: 'Tables 2, 3, 4, 5, and 6 from the BeDiscovER EACL 2026 paper (2026.eacl-long.207, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean across all five BeDiscovER discourse tasks (Tables 2 to 6): Task 1 Discourse Marker Understanding (9-col mean), Task 2 Temporal Reasoning (3-dataset mean), Task 3 Discourse Relation Recognition (6-framework mean), Task 4 Sentence Ordering (7-dataset Acc mean), and Task 5 Dialogue Discourse Parsing (3-dataset Full F1 mean).',
  parts: {
    task1Dm: { name: 'Task 1 Discourse Marker Understanding', group: 'Task' },
    task2Temp: { name: 'Task 2 Temporal Reasoning', group: 'Task' },
    task3Rel: { name: 'Task 3 Discourse Relation Recognition', group: 'Task' },
    task4Order: { name: 'Task 4 Sentence Ordering', group: 'Task' },
    task5Dial: { name: 'Task 5 Dialogue Discourse Parsing', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2Sec = sliceBetween(text, /Just-Manual \(acc\.\)/, /Table 2:\s*Task \(1\)/i, 6000);
    const p6 = text.split('\f').find((p) => /Table 3:\s*Task \(2\)/.test(p) && /Table 4:\s*Task \(3\)/.test(p));
    if (!p6) throw new Error('bediscover: Page with Tables 3 and 4 not found');
    const p6Lines = p6.split(/\r?\n/);
    const hdrLine = p6Lines.find((l) => /TBD\s+TDD-Man/.test(l) && /DEP\s+eRST/.test(l));
    if (!hdrLine) throw new Error('bediscover: Table 3/4 split header not found');
    const splitCol = Math.max(60, hdrLine.indexOf('Model') - 2);
    const t3Sec = p6Lines.map((l) => l.slice(0, splitCol)).join('\n');
    const t4Sec = p6Lines.map((l) => l.slice(splitCol)).join('\n');
    const t5Sec = sliceBetween(text, /AAN abstract\s+ArXiv abstract/, /Table 5:\s*Task \(4\)/i, 6000);
    const t6Sec = sliceBetween(text, /STAC\s+Molweni\s+MSDC/, /Table 6:\s*Task \(5\)/i, 6000);

    const t2 = parseRowsByModel(t2Sec, 9, true);
    const t3 = parseRowsByModel(t3Sec, 3, true);
    const t4 = parseRowsByModel(t4Sec, 6, false);
    const t5 = parseRowsByModel(t5Sec, 14, false);
    const t6 = parseRowsByModel(t6Sec, 6, true);

    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const rows: LeaderboardRow[] = [];
    for (const raw of MODELS) {
      const v2 = t2.get(raw);
      const v3 = t3.get(raw);
      const v4 = t4.get(raw);
      const v5 = t5.get(raw);
      const v6 = t6.get(raw);
      if (!v2 || !v3 || !v4 || !v5 || !v6) {
        throw new Error(`bediscover: missing task scores for ${raw} (t2=${!!v2}, t3=${!!v3}, t4=${!!v4}, t5=${!!v5}, t6=${!!v6})`);
      }
      const task1Dm = mean(v2);
      const task2Temp = mean(v3);
      const task3Rel = mean(v4);
      // Task 4 Table 5 has 7 pairs of (PMR, Acc); use the 7 Acc columns.
      const task4Order = mean([v5[1], v5[3], v5[5], v5[7], v5[9], v5[11], v5[13]]);
      // Task 5 Table 6 has 3 pairs of (Link, Full); use the 3 Full F1 columns.
      const task5Dial = mean([v6[1], v6[3], v6[5]]);
      const score = round((task1Dm + task2Temp + task3Rel + task4Order + task5Dial) / 5, 2);
      const { model, setting } = mapModel(raw);
      rows.push({
        model,
        setting,
        score,
        metrics: { task1Dm, task2Temp, task3Rel, task4Order, task5Dial },
      });
    }
    if (rows.length !== 10) throw new Error(`bediscover: expected 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
