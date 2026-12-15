import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.07167';

// Exact checkpoints from Table 16 of arXiv:2606.07167
const MODEL_ALIAS: Record<string, string> = {
  'LLaMA-3.3-70B': 'Llama 3.3 70B',
  'LLaMA-3.2-3B': 'Llama 3.2 3B',
  'LLaMA-3.1-8B': 'Llama 3.1 8B',
  'LLaMA-4-Scout-17B-16E': 'Llama 4 Scout',
  'LLaMA-4-Maverick-17B-128E': 'Llama 4 Maverick',
  'Ministral-3-3B': 'Ministral-3-3B-Instruct-2512',
  'Ministral-3-8B': 'Ministral-3-8B-Instruct-2512',
  'Phi-4-mini': 'Phi-4 Mini',
};

const board: Leaderboard = {
  benchmark: 'urdummlu',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 4 and 16 from the UrduMMLU paper (arXiv:2606.07167).',
  headline: 'Overall zero-shot accuracy (%) under native Urdu prompting across all 26,389 items (Table 4).',
  parts: {
    stem: { name: 'STEM', group: 'Domain' },
    humanities: { name: 'Humanities', group: 'Domain' },
    socialSciences: { name: 'Social Sciences', group: 'Domain' },
    profession: { name: 'Profession', group: 'Domain' },
    other: { name: 'Other', group: 'Domain' },
  },
  stats: {
    englishPromptOverall: { name: 'English Prompt Overall', unit: '%', better: 'higher', note: 'Overall zero-shot accuracy under English prompting (Table 4)' },
    urduInvalidRate: { name: 'Urdu Invalid Rate', unit: '%', better: 'lower', note: 'Unparsable response rate under Urdu prompting (Table 4)' },
    englishInvalidRate: { name: 'English Invalid Rate', unit: '%', better: 'lower', note: 'Unparsable response rate under English prompting (Table 4)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /UrduMMLU/i.test(t.caption));
    if (!t4) throw new Error('urdummlu: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t4.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (raw.startsWith('Open-weight Models:')) open = true;
      if (raw === 'Proprietary Models') open = false;
      if (raw === 'Urdu Models') open = undefined;
      if (!raw || isRefRow(raw) || /Models$/i.test(raw) || /Parameters$/i.test(raw)) continue;
      // Cols: 0=Model, 1-6=EN STEM..Overall, 7=EN Inv%, 8=blank, 9-14=UR STEM..Overall, 15=UR Inv%
      const enAll = firstNum(r[6]);
      const enInv = firstNum(r[7]);
      const urStem = firstNum(r[9]);
      const urHum = firstNum(r[10]);
      const urSs = firstNum(r[11]);
      const urProf = firstNum(r[12]);
      const urOther = firstNum(r[13]);
      const urAll = firstNum(r[14]);
      const urInv = firstNum(r[15]);
      if (urAll === undefined) continue;

      const metrics: Record<string, number> = {};
      if (urStem !== undefined) metrics.stem = round(urStem);
      if (urHum !== undefined) metrics.humanities = round(urHum);
      if (urSs !== undefined) metrics.socialSciences = round(urSs);
      if (urProf !== undefined) metrics.profession = round(urProf);
      if (urOther !== undefined) metrics.other = round(urOther);
      if (enAll !== undefined) metrics.englishPromptOverall = round(enAll);
      if (urInv !== undefined) metrics.urduInvalidRate = round(urInv);
      if (enInv !== undefined) metrics.englishInvalidRate = round(enInv);

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, ...(open !== undefined ? { open } : {}), score: round(urAll), metrics });
    }
    return rows;
  },
};

export default board;
