import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parseModelAndSetting(raw: string): { model: string; setting: string } {
  let s = raw.trim();
  let paradigm = 'Direct';
  if (/\(IR\)$/i.test(s)) {
    paradigm = 'Incremental Repair';
    s = s.replace(/\s*\(IR\)$/i, '').trim();
  } else if (/\(AC\)$/i.test(s)) {
    paradigm = 'Agent Collaboration';
    s = s.replace(/\s*\(AC\)$/i, '').trim();
  }
  let mode = '';
  if (/\bThink(?:ing)?$/i.test(s)) {
    mode = 'thinking';
    s = s.replace(/\s+Think(?:ing)?$/i, '').trim();
  } else if (/\bReasoner$/i.test(s)) {
    mode = 'thinking';
    s = s.replace(/\s+Reasoner$/i, '').trim();
  } else if (/\bChat$/i.test(s)) {
    mode = 'non-thinking';
    s = s.replace(/\s+Chat$/i, '').trim();
  }
  const setting = mode ? (paradigm === 'Direct' ? mode : `${mode}, ${paradigm}`) : paradigm;
  return { model: guardSnapshot(s), setting };
}

const board: Leaderboard = {
  benchmark: 'molvibench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.02351',
  feed: 'https://arxiv.org/html/2605.02351',
  terms: 'Tables 4 and 5 from the MolViBench paper (arXiv:2605.02351, CC BY 4.0).',
  headline: 'Overall Pass@1 rate across 358 molecular programming tasks spanning five Bloom taxonomy cognitive levels.',
  parts: {
    l1: 'Level 1 (Remember)',
    l2: 'Level 2 (Apply)',
    l3: 'Level 3 (Analyze)',
    l4: 'Level 4 (Evaluate)',
    l5: 'Level 5 (Create)',
  },
  stats: {
    maxTokens: { name: 'Maximum tokens', unit: 'tokens', note: 'Configured token limit for the inference paradigm in Table 5. This is a limit, not measured output usage.' },
    exec: { name: 'Executable Rate', unit: '%', better: 'higher' },
    em: { name: 'Exact Match', unit: '%', better: 'higher' },
    fallback: { name: 'Fallback Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.02351');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Full results.*MolViBench/i.test(t.caption));
    if (!tbl) throw new Error('MolViBench Table 4 not found');
    const config = tables.find((t) => /^Table 5\b/i.test(t.caption) && /inference paradigm/i.test(t.caption));
    const limits = config?.rows.find((r) => r[0] === 'Max tokens');
    if (!config || !limits) throw new Error('MolViBench Table 5 token limits missing');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const exec = firstNum(r[1]);
      const em = firstNum(r[2]);
      const p1 = firstNum(r[3]);
      const fallback = firstNum(r[4]);
      const l1 = firstNum(r[5]);
      const l2 = firstNum(r[6]);
      const l3 = firstNum(r[7]);
      const l4 = firstNum(r[8]);
      const l5 = firstNum(r[9]);
      if (p1 === undefined) continue;
      const { model, setting } = parseModelAndSetting(raw);
      const paradigm = setting.endsWith('Agent Collaboration') ? 'Agent Collaboration'
        : setting.endsWith('Incremental Repair') ? 'Incremental Repair' : 'Direct';
      const limit = limits[config.rows[0].indexOf(paradigm)];
      if (!/^[1-9]\d*$/.test(limit)) throw new Error('Invalid token limit for ' + paradigm);
      rows.push({
        model,
        setting,
        score: p1,
        metrics: {
          maxTokens: Number(limit),
          ...(l1 !== undefined ? { l1 } : {}),
          ...(l2 !== undefined ? { l2 } : {}),
          ...(l3 !== undefined ? { l3 } : {}),
          ...(l4 !== undefined ? { l4 } : {}),
          ...(l5 !== undefined ? { l5 } : {}),
          ...(exec !== undefined ? { exec } : {}),
          ...(em !== undefined ? { em } : {}),
          ...(fallback !== undefined ? { fallback } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
