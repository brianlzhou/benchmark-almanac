// SOP-Maze evaluates LLMs on applying written Standard Operating Procedures across 23 business scenarios.
// Table 4 reports Overall score, 10 High-Rule-Sensitivity (HRS) tasks, and HRS overall (values multiplied by 100).
// Table 5 reports 13 Low-Rule-Sensitivity (LRS) tasks and LRS overall for the same 18 model configurations.
// Overall score from Table 4 is the headline score, with HRS overall and LRS overall plus all 23 scenario scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-acl.715.pdf';

function splitModelSetting(raw: string): { model: string; setting?: string } {
  if (raw === 'Doubao-Seed-1.6-ThinkingOn') return { model: 'Doubao-Seed-1.6', setting: 'Thinking' };
  if (raw === 'Doubao-Seed-1.6-ThinkingOff') return { model: 'Doubao-Seed-1.6', setting: 'No thinking' };
  if (raw === 'o3-mini (high)') return { model: 'o3-mini', setting: 'High reasoning effort' };
  if (raw === 'Gemini-2.5-Flash-Preview') return { model: 'Gemini-2.5-Flash-Preview (snapshot unspecified)' };
  if (raw.endsWith('-Thinking')) return { model: raw.slice(0, -'-Thinking'.length), setting: 'Thinking' };
  return { model: raw };
}

const parts: Leaderboard['parts'] = {
  hrs_oa: { name: 'HRS Overall', group: 'Summary', unit: 'score', better: 'higher' },
  lrs_oa: { name: 'LRS Overall', group: 'Summary', unit: 'score', better: 'higher' },
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`h${i + 1}`, { name: `H${i + 1}`, group: 'HRS', unit: 'score', better: 'higher' }])),
  ...Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`l${i + 1}`, { name: `L${i + 1}`, group: 'LRS', unit: 'score', better: 'higher' }])),
};

const board: Leaderboard = {
  benchmark: 'sop-maze',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.715/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.findings-acl.715/.',
  aliases: {
    'GPT-4o-0513': 'gpt-4o-may-2024',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'Doubao-Seed-1.6': 'doubao-seed-1-6',
  },
  parts,
  async fetch() {
    const pdf = await pdfText(feed);
    const t4 = pdf.split('Table 4: Model Performance on HRS Tasks')[0]?.split('Table 3: Part A: HRS Task Performance').at(-1);
    const t5 = pdf.split('Table 5: Model Performance on LRS Tasks')[0]?.split('Table 4: Model Performance on HRS Tasks').at(-1);
    if (!t4?.includes('HRS OA') || !t5?.includes('LRS OA')) {
      throw new Error('Missing Table 4 or Table 5 in SOP-Maze paper');
    }

    const hrsMap = new Map<string, number[]>();
    for (const line of t4.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s+((?:\d+\s+){11}\d+)\s*$/);
      if (!m) continue;
      const name = m[1].trim();
      if (name === 'Model') continue;
      hrsMap.set(name, m[2].trim().split(/\s+/).map(Number));
    }

    const lrsMap = new Map<string, number[]>();
    for (const line of t5.split('\n')) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ()]+?)\s+((?:\d+\s+){13}\d+)\s*$/);
      if (!m) continue;
      const name = m[1].trim();
      if (name === 'Model') continue;
      lrsMap.set(name, m[2].trim().split(/\s+/).map(Number));
    }

    if (hrsMap.size !== 18 || lrsMap.size !== 18) {
      throw new Error(`Expected 18 rows in SOP-Maze Tables 4 and 5, got ${hrsMap.size} and ${lrsMap.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, hVals] of hrsMap.entries()) {
      const lVals = lrsMap.get(raw);
      if (!lVals) throw new Error(`Missing LRS row for ${raw}`);
      const { model, setting } = splitModelSetting(raw);
      const metrics: Record<string, number> = {
        hrs_oa: hVals[11],
        lrs_oa: lVals[13],
      };
      for (let i = 0; i < 10; i++) metrics[`h${i + 1}`] = hVals[i + 1];
      for (let i = 0; i < 13; i++) metrics[`l${i + 1}`] = lVals[i];
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: hVals[0],
        metrics,
      });
    }
    return checked(rows, 18);
  },
};

export default board;
