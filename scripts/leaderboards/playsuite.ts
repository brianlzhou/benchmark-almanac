import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

// Full Hugging Face checkpoint names verified from Table 7 of arXiv:2610.07127
const MODEL_MAP: Record<string, string> = {
  'Qwen3-Omni-30B-A3B': 'Qwen3-Omni-30B-A3B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
  'GUI-Owl-1.5-8B': 'GUI-Owl-1.5-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'playsuite',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.07127',
  feed: 'https://arxiv.org/html/2610.07127',
  terms: 'Table 2 from the PlaySuite paper (arXiv:2610.07127, CC BY 4.0).',
  headline: 'Mean Partial+ milestone attainment rate across itch.io and PyWeek no-history gameplay runs.',
  stats: {
    itchPartial: { name: 'itch.io Partial+ Rate', unit: '%' },
    pyweekPartial: { name: 'PyWeek Partial+ Rate', unit: '%' },
    itchProgress: { name: 'itch.io No-History Progress', unit: 'score' },
    pyweekProgress: { name: 'PyWeek No-History Progress', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.07127');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /PlaySuite/i.test(t.caption));
    if (!tbl) throw new Error('PlaySuite Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$|^Vision-Language|^Computer-Use/i.test(name) || isRefRow(name)) continue;
      const itchNoHist = firstNum(r[2]);
      const itchPart = firstNum(r[3]);
      const pyNoHist = firstNum(r[5]);
      const pyPart = firstNum(r[6]);
      if (itchPart === undefined || pyPart === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round((itchPart + pyPart) / 2, 1),
        metrics: {
          itchPartial: itchPart,
          pyweekPartial: pyPart,
          ...(itchNoHist !== undefined ? { itchProgress: itchNoHist } : {}),
          ...(pyNoHist !== undefined ? { pyweekProgress: pyNoHist } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
