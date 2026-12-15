import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Gpt-Image-2$/i.test(s)) return 'GPT-Image-2';
  if (/^Gpt-Image-1\.5$/i.test(s)) return 'GPT-Image-1.5';
  if (/^Qwen-Image-Edit$/i.test(s)) return 'Qwen-Image-Edit-2511';
  if (/^Omnigen2$/i.test(s)) return 'OmniGen2';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'handedit',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.12122',
  feed: 'https://arxiv.org/html/2608.12122',
  terms: 'Tables 4, 6, and S8 from the HandEdit paper (arXiv:2608.12122, CC BY 4.0).',
  headline: 'Unweighted mean VLM Judge editing score across the Hand-only and Hand-Arm evaluation tracks on HandEdit (0 to 1 scale).',
  parts: {
    handOnlyVlm: 'Hand-only VLM Score',
    handArmVlm: 'Hand-Arm VLM Score',
  },
  stats: {
    handOnlyStruct: { name: 'Hand-only Structural Fidelity', unit: 'score', better: 'higher' },
    handArmStruct: { name: 'Hand-Arm Structural Fidelity', unit: 'score', better: 'higher' },
    handOnlyId: { name: 'Hand-only ID Fidelity', unit: 'score', better: 'higher' },
    handArmId: { name: 'Hand-Arm ID Fidelity', unit: 'score', better: 'higher' },
    handOnlyInteract: { name: 'Hand-only Interaction Fidelity', unit: 'score', better: 'higher' },
    handArmInteract: { name: 'Hand-Arm Interaction Fidelity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.12122');
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Hand-only Embodiment-Aware/i.test(t.caption));
    const t6 = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /Hand-Arm Embodiment-Aware/i.test(t.caption));
    if (!t4 || !t6) throw new Error('HandEdit Tables 4 and 6 not found');
    const byModel = new Map<string, Record<string, number>>();
    for (const [tbl, prefix] of [[t4, 'handOnly'], [t6, 'handArm']] as const) {
      for (const r of tbl.rows) {
        const raw = r[0]?.trim() ?? '';
        if (!raw || /^Model$/i.test(raw) || /^Pseudo-GT$/i.test(raw) || isRefRow(raw)) continue;
        const struct = firstNum(r[2]);
        const idFid = firstNum(r[3]);
        const interact = firstNum(r[4]);
        const vlm = firstNum(r[7]);
        if (vlm === undefined) continue;
        const model = normalizeModel(raw);
        const cur = byModel.get(model) ?? {};
        cur[`${prefix}Vlm`] = vlm;
        if (struct !== undefined) cur[`${prefix}Struct`] = struct;
        if (idFid !== undefined) cur[`${prefix}Id`] = idFid;
        if (interact !== undefined) cur[`${prefix}Interact`] = interact;
        byModel.set(model, cur);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, m] of byModel) {
      if (m.handOnlyVlm === undefined || m.handArmVlm === undefined) continue;
      rows.push({
        model,
        score: round((m.handOnlyVlm + m.handArmVlm) / 2, 3),
        metrics: m,
      });
    }
    return rows;
  },
};

export default board;
