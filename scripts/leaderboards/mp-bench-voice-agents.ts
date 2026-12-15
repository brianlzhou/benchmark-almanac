import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-Omni': 'Qwen3-Omni-30B-A3B-Instruct',
  'Gemini-2.5 Live': 'Gemini 2.5 Live (snapshot unspecified)',
  'Gemini-3.1 Live': 'Gemini 3.1 Flash Live',
};

const board: Leaderboard = {
  benchmark: 'mp-bench-voice-agents',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.13076',
  feed: 'https://arxiv.org/html/2609.13076',
  terms: 'Table 3 from the MP-Bench paper (arXiv:2609.13076, CC BY 4.0).',
  headline: 'Overall spoken multi-party discussion understanding accuracy for native non-realtime and realtime voice agents from Table 3.',
  stats: {
    spkNameAcc: { name: 'Speaker Name Accuracy', unit: '%' },
    discTtAcc: { name: 'Discussion Turn-Taking Accuracy', unit: '%' },
    discAppAcc: { name: 'Discussion Appropriateness', unit: '%' },
    turnAppAcc: { name: 'Turn-Based Appropriateness', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.13076');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Main MP-Bench results/i.test(t.caption));
    if (!tbl) throw new Error('MP-Bench Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let section = '';
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw) continue;
      if (/^Text\s+LLMs$/i.test(raw)) { section = 'Text LLM'; continue; }
      if (/^Non-realtime/i.test(raw)) { section = 'Non-realtime'; continue; }
      if (/^Realtime/i.test(raw)) { section = 'Realtime'; continue; }
      if (section === 'Text LLM' || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const oa = firstNum(r[1]);
      const spk = firstNum(r[2]);
      const discTt = firstNum(r[4]);
      const discApp = firstNum(r[5]);
      const turnApp = firstNum(r[8]);
      if (oa === undefined) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        ...(section ? { setting: section } : {}),
        score: oa,
        metrics: {
          ...(spk !== undefined ? { spkNameAcc: spk } : {}),
          ...(discTt !== undefined ? { discTtAcc: discTt } : {}),
          ...(discApp !== undefined ? { discAppAcc: discApp } : {}),
          ...(turnApp !== undefined ? { turnAppAcc: turnApp } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
