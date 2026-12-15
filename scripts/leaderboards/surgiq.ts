import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.08071';

// Table A6 lists both Base and Instruct variants for Qwen2.5-32B/72B.
// Keep Base checkpoints distinct so they do not collide with catalog Qwen2.5 Instruct entries.
const MODEL_ALIAS: Record<string, string> = {
  'Qwen2.5-32B': 'Qwen2.5-32B (Base)',
  'Qwen2.5-72B': 'Qwen2.5-72B (Base)',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Ministral-3-8B-Instruct': 'Ministral-3-8B-Instruct-2512',
  'Ministral-3-8B-Reasoning': 'Ministral-3-8B-Reasoning-2512',
  'Ministral-3-14B-Reasoning': 'Ministral-3-14B-Reasoning-2512',
};

const board: Leaderboard = {
  benchmark: 'surgiq',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 4, A2, and A3 from the SurgiQ paper (arXiv:2606.08071).',
  headline: 'Overall zero-shot accuracy (%) across 13,055 surgical multiple-choice questions after duplicate filtering (Table 4).',
  parts: {
    reasoning: { name: 'Reasoning', group: 'Question type' },
    caseBased: { name: 'Case-based', group: 'Question type' },
    bestOption: { name: 'Best-option', group: 'Question type' },
    negative: { name: 'Negative', group: 'Question type' },
    genSurg: { name: 'General Surgery', group: 'Specialty' },
    neurosurg: { name: 'Neurosurgery', group: 'Specialty' },
    robotic: { name: 'Robotic Surgery', group: 'Specialty' },
    ortho: { name: 'Orthopedics', group: 'Specialty' },
    critical: { name: 'Critical Care', group: 'Specialty' },
    laparosc: { name: 'Laparoscopic Surgery', group: 'Specialty' },
  },
  stats: {
    shuffledAcc: { name: 'Shuffled-option Accuracy', unit: '%', better: 'higher', note: 'Accuracy under shuffled answer option order (Table A3)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /SurgiQ/i.test(t.caption));
    if (!t4) throw new Error('surgiq: Table 4 not found');

    const tA2 = tables.find((t) => /Table\s*A2\b/i.test(t.caption));
    const domMap = new Map<string, Record<string, number>>();
    const domKeys = ['genSurg', 'neurosurg', 'robotic', 'ortho', 'critical', 'laparosc'] as const;
    if (tA2) {
      for (const r of tA2.rows.slice(1)) {
        const m = r[0]?.trim() ?? '';
        if (!m) continue;
        const d: Record<string, number> = {};
        for (let i = 0; i < domKeys.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) d[domKeys[i]] = round(v);
        }
        domMap.set(m.toLowerCase(), d);
      }
    }

    const tA3 = tables.find((t) => /Table\s*A3\b/i.test(t.caption));
    const shufMap = new Map<string, number>();
    if (tA3) {
      for (const r of tA3.rows.slice(1)) {
        const m = r[0]?.trim() ?? '';
        const sh = firstNum(r[2]);
        if (m && sh !== undefined) shufMap.set(m.toLowerCase(), round(sh));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const reas = firstNum(r[1]);
      const cas = firstNum(r[2]);
      const best = firstNum(r[3]);
      const neg = firstNum(r[4]);
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (reas !== undefined) metrics.reasoning = round(reas);
      if (cas !== undefined) metrics.caseBased = round(cas);
      if (best !== undefined) metrics.bestOption = round(best);
      if (neg !== undefined) metrics.negative = round(neg);
      const dm = domMap.get(raw.toLowerCase());
      if (dm) Object.assign(metrics, dm);
      const sh = shufMap.get(raw.toLowerCase());
      if (sh !== undefined) metrics.shuffledAcc = sh;

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, score: round(avg), metrics });
    }
    return rows;
  },
};

export default board;
