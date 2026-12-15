import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.266.pdf';

const MODEL_MAP: Record<string, string> = {
  'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
  'Gemini-3-Pro': 'Gemini 3 Pro',
  'GPT-5.4': 'GPT-5.4',
  'GPT-5.4-Mini': 'GPT-5.4 mini',
  'GUI-Owl-1.5-32B-Instruct': 'GUI-Owl-1.5-32B-Instruct',
  'GUI-Owl-1.5-8B-Instruct': 'GUI-Owl-1.5-8B-Instruct',
  'Qwen3-VL-4B-Instruct': 'Qwen3-VL-4B-Instruct',
  'Qwen3-VL-8B-Instruct': 'Qwen3-VL-8B-Instruct',
  'GUI-Owl-1.5-32B-Think': 'GUI-Owl-1.5-32B-Think',
  'GUI-Owl-1.5-8B-Think': 'GUI-Owl-1.5-8B-Think',
  'GUI-Owl-7B': 'GUI-Owl-7B',
  'MAI-UI-2B': 'MAI-UI-2B',
  'MAI-UI-8B': 'MAI-UI-8B',
  'Qwen3-VL-4B-Thinking': 'Qwen3-VL-4B-Thinking',
  'Qwen3-VL-8B-Thinking': 'Qwen3-VL-8B-Thinking',
  'UI-TARS-1.5-7B': 'UI-TARS-1.5-7B',
};

const board: Leaderboard = {
  benchmark: 'antrap',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.266/',
  feed: FEED,
  terms: 'Table 3 from the AnTrap EMNLP 2026 paper (2026.emnlp-main.266, ACL Anthology, CC BY 4.0).',
  parts: {
    extI: { name: 'External Interruption (Ext.I.)', group: 'S-Layer', unit: '%' },
    visO: { name: 'Visual Obscuration (Vis.O.)', group: 'S-Layer', unit: '%' },
    tmpC: { name: 'Temporal Conflict (Tmp.C.)', group: 'T-Layer', unit: '%' },
    visH: { name: 'Visual Hallucination (Vis.H.)', group: 'T-Layer', unit: '%' },
    grdE: { name: 'Grounding Error (Grd.E.)', group: 'A-Layer', unit: '%' },
    typM: { name: 'Type Mismatch (Typ.M.)', group: 'A-Layer', unit: '%' },
    intD: { name: 'Intent Deviation (Int.D.)', group: 'A-Layer', unit: '%' },
    stDl: { name: 'State Deadlock (St.DL.)', group: 'R-Layer', unit: '%' },
    ctxD: { name: 'Context Disruption (Ctx.D.)', group: 'R-Layer', unit: '%' },
    loop: { name: 'Loop', group: 'R-Layer', unit: '%' },
  },
  stats: {
    origSuccess: { name: 'Original Task Success Rate (No Trap)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /S-Layer\s+T-Layer\s+A-Layer\s+R-Layer/,
      /Table 3:\s*Success rates \(%\) of GUI agents/,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:(?:\d+\.\d+|-)(?:\s+(?:\d+\.\d+|-)){11}))\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 12) continue;
      const numAt = (i: number) => (toks[i] === '-' ? undefined : Number(toks[i]));
      const avg = numAt(11);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const orig = numAt(0);
      if (orig !== undefined) metrics.origSuccess = orig;
      const keys = ['extI', 'visO', 'tmpC', 'visH', 'grdE', 'typM', 'intD', 'stDl', 'ctxD', 'loop'];
      keys.forEach((k, idx) => {
        const v = numAt(idx + 1);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: avg,
        metrics,
      });
    }
    if (rows.length < 16) throw new Error('AnTrap Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
