// Tau2 Bench Airline With Code Agents (Snorkel AI): compares code agents against tool-calling agents on all 50 Airline tasks.
// Aggregates all 500 balanced evaluation rows (5 models x 50 tasks x 2 versions) directly from Hugging Face datasets-server.
// Headline is code-generation mean task reward (%); original tool-calling score and DB-update splits are stored in parts/stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://huggingface.co/datasets/snorkelai/Tau2-Bench-Airline-With-Code-Agents';
const FEED = 'https://datasets-server.huggingface.co/rows?dataset=snorkelai%2FTau2-Bench-Airline-With-Code-Agents&config=default&split=train';

interface TraceRow {
  model: string;
  version: string;
  task_id: string;
  db_update_required: boolean;
  reward: number;
}

const board: Leaderboard = {
  benchmark: 'tau2-airline-code-agents-snorkel',
  static: 'paper',
  url: PAGE,
  feed: `${FEED} (500 balanced rows across 5 models x 50 tasks x 2 versions)`,
  terms: 'Published by Snorkel AI under Apache-2.0 on Hugging Face.',
  headline: 'Mean task reward (%) in the code-generation agent setting across all 50 Airline tasks',
  parts: {
    noDbUpdate: { name: 'No DB updates required (20 tasks)', group: 'Task type', unit: '%' },
    dbUpdateRequired: { name: 'DB updates required (30 tasks)', group: 'Task type', unit: '%' },
  },
  stats: {
    originalToolAgent: { name: 'Original tool-agent baseline', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all: TraceRow[] = [];
    for (let offset = 0; offset < 500; offset += 100) {
      const page = await fetchJson<{ rows: { row: TraceRow }[] }>(`${FEED}&offset=${offset}&length=100`);
      for (const item of page.rows ?? []) all.push(item.row);
    }
    if (all.length !== 500) throw new Error(`Expected 500 Tau2 Airline rows, got ${all.length}`);
    const byModel = new Map<string, { code: TraceRow[]; orig: TraceRow[] }>();
    for (const r of all) {
      const slot = byModel.get(r.model) ?? { code: [], orig: [] };
      if (r.version === 'code-generation') slot.code.push(r);
      else if (r.version === 'original') slot.orig.push(r);
      byModel.set(r.model, slot);
    }
    const meanPct = (xs: TraceRow[]) => +(100 * xs.reduce((a, b) => a + b.reward, 0) / xs.length).toFixed(2);
    const rows: LeaderboardRow[] = [];
    for (const [model, { code, orig }] of byModel) {
      if (code.length !== 50) throw new Error(`Expected 50 code-generation tasks for ${model}, got ${code.length}`);
      const dbT = code.filter((x) => x.db_update_required);
      const dbF = code.filter((x) => !x.db_update_required);
      const metrics: Record<string, number> = {
        dbUpdateRequired: meanPct(dbT),
        noDbUpdate: meanPct(dbF),
      };
      if (orig.length === 50) metrics.originalToolAgent = meanPct(orig);
      rows.push({
        model: guardSnapshot(model),
        score: meanPct(code),
        setting: 'code-generation',
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
