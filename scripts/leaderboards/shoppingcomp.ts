// ShoppingComp (arXiv:2511.22978, ByteDance): open-world e-commerce shopping-agent benchmark of
// 145 instances and 558 scenarios curated by 35 experts. Table 2 reports Answer Match (headline F1),
// Score of Products (SoP), Scenario Coverage and Rationale Validity (RV) across 9 API LLM runs
// (5 independent runs each; snapshots from Appendix D) and 2 hosted DeepResearch web products.
// Table 3 reports Safety Rubric Pass Rate on safety-critical trap questions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2511.22978';

function getFigTable(html: string, id: string): string[][] {
  const parts = html.split(`id="${id}"`);
  if (parts.length !== 2) throw new Error(`ShoppingComp figure ${id} not found`);
  const ts = paperTables(parts[1].split('</figure>')[0]);
  if (!ts.length) throw new Error(`ShoppingComp table missing in ${id}`);
  return grid(ts[0]);
}

const ENTRY_MAP: Record<string, { model: string; setting?: string; api: boolean }> = {
  'GPT-5.2': { model: 'GPT-5.2-2025-12-11', api: true },
  'GPT-5': { model: 'GPT-5-2025-08-07', api: true },
  'GPT-4o': { model: 'GPT-4o-2024-11-20', api: true },
  'Gemini-3-pro': { model: 'Gemini-3-Pro', api: true },
  'Gemini-2.5-pro': { model: 'Gemini-2.5-Pro', api: true },
  'Gemini-2.5-flash': { model: 'Gemini-2.5-Flash (snapshot unspecified)', api: true },
  'Deepseek-v3.2 w/ thinking': { model: 'DeepSeek-V3.2-251201', setting: 'thinking', api: true },
  'Deepseek-v3.2 w/o thinking': { model: 'DeepSeek-V3.2-251201', setting: 'no thinking', api: true },
  'Grok-4': { model: 'Grok-4', api: true },
  'ChatGPT DeepResearch': { model: 'ChatGPT DeepResearch', api: false },
  'Gemini DeepResearch': { model: 'Gemini DeepResearch', api: false },
};

const board: Leaderboard = {
  benchmark: 'shoppingcomp',
  url: `${FEED}#S5.T2`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  notModels: /^(?:Experts|Annotators?)$/i,
  stats: {
    std: { name: 'Answer Match F1 SD', unit: '%' },
    precision: { name: 'Answer Match precision', unit: '%', better: 'higher' },
    recall: { name: 'Answer Match recall', unit: '%', better: 'higher' },
    sop: { name: 'Score of Products (SoP)', unit: '%', better: 'higher' },
    scenarioPrecision: { name: 'Scenario Coverage precision', unit: '%', better: 'higher' },
    scenarioRecall: { name: 'Scenario Coverage recall', unit: '%', better: 'higher' },
    scenarioF1: { name: 'Scenario Coverage F1', unit: '%', better: 'higher' },
    rationaleValidity: { name: 'Rationale Validity (RV)', unit: '%', better: 'higher' },
    safetyPassRate: { name: 'Safety rubric pass rate', unit: '%', better: 'higher', note: 'Pass rate on safety-critical trap questions (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    if (!html.includes('GPT-5.2-2025-12-11') || !html.includes('GPT-5-2025-08-07') || !html.includes('GPT-4o-2024-11-20')) {
      throw new Error('ShoppingComp Appendix D snapshot declarations changed');
    }
    const t2 = getFigTable(html, 'S5.T2');
    if (t2.length !== 27 || t2[1].join('|') !== 'Model|Prec.|Rec.|F1|Avg|Prec.|Rec.|F1|Avg') {
      throw new Error(`ShoppingComp Table 2 shape changed: rows=${t2.length}, hdr=${t2[1]?.join('|')}`);
    }
    const t3 = getFigTable(html, 'S5.T3');
    const safety = new Map<string, number>();
    for (const r of t3.slice(1)) {
      const name = r[0].trim();
      const m = r[1].trim().match(/^(\d+(?:\.\d+)?)/);
      if (name && m) safety.set(name, Number(m[1]));
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < t2.length; i++) {
      const r = t2[i];
      const label = r[0].trim();
      const spec = ENTRY_MAP[label];
      if (!spec) continue;
      const metrics: Record<string, number> = {
        precision: numberCell(r[1]),
        recall: numberCell(r[2]),
        sop: numberCell(r[4]),
        scenarioPrecision: numberCell(r[5]),
        scenarioRecall: numberCell(r[6]),
        scenarioF1: numberCell(r[7]),
        rationaleValidity: numberCell(r[8]),
      };
      if (spec.api) {
        const next = t2[i + 1];
        if (!next || next[0].trim() !== 'Std') throw new Error(`ShoppingComp missing Std row for ${label}`);
        metrics.std = numberCell(next[3]);
      }
      const sp = safety.get(label);
      if (sp === undefined) throw new Error(`ShoppingComp Table 3 missing ${label}`);
      metrics.safetyPassRate = sp;

      const row: LeaderboardRow = {
        model: spec.model,
        score: numberCell(r[3]),
        metrics,
      };
      if (spec.setting) row.setting = spec.setting;
      if (spec.api) row.trials = 5;
      rows.push(row);
    }
    return checked(rows, 11);
  },
};

export default board;
