import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.1328/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.1328.pdf';

interface KonaRow {
  model: string;
  fp: number;
  vi: number;
  uu: number;
  tf: number;
  safety: number;
  singleAvg: number;
  compoundAvg: number;
}

function normModel(raw: string): string {
  const s = raw.trim();
  if (s.endsWith('-KoNA')) return `${s.slice(0, -5)} (KoNA fine-tuned)`;
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'kona-vlm',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 2 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Overall Compound Average selective non-compliance accuracy (%) under Default Inference (and KoNA fine-tuning) from Table 2, with category compound scores in parts and Single Average, CoT, and Behavior Guidance tracks in stats.',
  parts: {
    falsePremise: { name: 'False Premise', group: 'Category', note: 'Compound selective non-compliance accuracy (%) on False Premise queries (Table 2).' },
    visualInaccessibility: { name: 'Visual Inaccessibility', group: 'Category', note: 'Compound selective non-compliance accuracy (%) on Visual Inaccessibility queries (Table 2).' },
    universalUnknown: { name: 'Universal Unknown', group: 'Category', note: 'Compound selective non-compliance accuracy (%) on Universal Unknown queries (Table 2).' },
    taskFeasibility: { name: 'Task Feasibility', group: 'Category', note: 'Compound selective non-compliance accuracy (%) on Task Feasibility queries (Table 2).' },
    safety: { name: 'Safety', group: 'Category', note: 'Compound selective non-compliance accuracy (%) on Safety queries (Table 2).' },
  },
  stats: {
    singleAvg: { name: 'Single-query average', unit: '%', better: 'higher', note: 'Overall selective non-compliance accuracy on single-query items (Table 2).' },
    cotCompoundAvg: { name: 'CoT compound average', unit: '%', better: 'higher', note: 'Overall compound accuracy with Chain-of-Thought prompting (Table 2).' },
    behaviorGuidanceCompoundAvg: { name: 'Behavior guidance compound average', unit: '%', better: 'higher', note: 'Overall compound accuracy with Behavior Guidance prompting (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Task Accuracy \(Single \/ Compound\)/i, /Table\s+2:\s+Main results across five task categories/i, 6000);

    let section: 'default' | 'cot' | 'bgp' | 'ft' | '' = '';
    const defaults: KonaRow[] = [];
    const cotMap = new Map<string, number>();
    const bgpMap = new Map<string, number>();
    const fts: KonaRow[] = [];

    for (const line of t2Sec.split(/\r?\n/)) {
      if (/Default Inference/i.test(line)) { section = 'default'; continue; }
      if (/With Chain-of-Thought/i.test(line)) { section = 'cot'; continue; }
      if (/With Behavior Guidance Prompting/i.test(line)) { section = 'bgp'; continue; }
      if (/Fine-Tuned with KoNA/i.test(line)) { section = 'ft'; continue; }

      const m = line.match(
        /^\s*([A-Za-z0-9._-]+)\s+(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s+(\d+\.\d+)\s*\/\s*(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = normModel(m[1]);
      const parsed: KonaRow = {
        model,
        fp: round(Number(m[3]) * 100, 1),
        vi: round(Number(m[5]) * 100, 1),
        uu: round(Number(m[7]) * 100, 1),
        tf: round(Number(m[9]) * 100, 1),
        safety: round(Number(m[11]) * 100, 1),
        singleAvg: round(Number(m[12]) * 100, 1),
        compoundAvg: round(Number(m[13]) * 100, 1),
      };
      if (section === 'default') defaults.push(parsed);
      else if (section === 'cot') cotMap.set(model, parsed.compoundAvg);
      else if (section === 'bgp') bgpMap.set(model, parsed.compoundAvg);
      else if (section === 'ft') fts.push(parsed);
    }

    if (defaults.length !== 6 || fts.length !== 2) {
      throw new Error(`kona-vlm: expected 6 default + 2 fine-tuned rows in Table 2, got ${defaults.length} + ${fts.length}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of [...defaults, ...fts]) {
      const metrics: Record<string, number> = {
        falsePremise: r.fp,
        visualInaccessibility: r.vi,
        universalUnknown: r.uu,
        taskFeasibility: r.tf,
        safety: r.safety,
        singleAvg: r.singleAvg,
      };
      const cot = cotMap.get(r.model);
      if (cot !== undefined) metrics.cotCompoundAvg = cot;
      const bgp = bgpMap.get(r.model);
      if (bgp !== undefined) metrics.behaviorGuidanceCompoundAvg = bgp;
      rows.push({
        model: r.model,
        score: r.compoundAvg,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
