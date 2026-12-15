import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Suite task counts verified from Table 2 of arXiv:2604.25914: DV-Sheet = 130, DV-Evol = 80, DV-Inter = 50 (total = 260).
const N_SHEET = 130;
const N_EVOL = 80;
const N_INTER = 50;
const N_TOTAL = N_SHEET + N_EVOL + N_INTER;

function canonicalName(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^GPT-5\.2\s*\(2025-12-11\)$/i.test(s)) return 'GPT-5.2';
  if (/^GPT-4\.1\s*\(2025-04-14\)$/i.test(s)) return 'GPT-4.1';
  if (/^Gemini-3-Pro\s*\(Preview\)$/i.test(s)) return 'Gemini 3 Pro Preview';
  return guardSnapshot(s);
}

function parseDvWorldAgentScores(rows: string[][], scoreCol: number): Map<string, { model: string; score: number }> {
  const out = new Map<string, { model: string; score: number }>();
  let inAgent = false;
  for (const r of rows) {
    const label = r[0]?.trim() ?? '';
    if (!label) continue;
    if (/^DV-World-Agent$/i.test(label)) { inAgent = true; continue; }
    if (/^(?:SheetCopilot|Openhands)/i.test(label)) { inAgent = false; continue; }
    if (!inAgent || isRefRow(label)) continue;
    const sc = firstNum(r[scoreCol]);
    if (sc === undefined) continue;
    const model = canonicalName(label);
    out.set(model.toLowerCase(), { model, score: sc });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'dv-world',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25914',
  feed: 'https://arxiv.org/html/2604.25914',
  terms: 'Tables 3, 4, and 5 from the DV-World paper (arXiv:2604.25914, CC BY 4.0).',
  headline: 'Task-count-weighted overall score across DV-Sheet (130), DV-Evol (80), and DV-Inter (50) for models evaluated on all three suites with DV-World-Agent.',
  reference: ['DV-World-Agent'],
  parts: {
    dvSheet: 'DV-Sheet (130 tasks)',
    dvEvol: 'DV-Evol (80 tasks)',
    dvInter: 'DV-Inter (50 tasks)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.25914');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /DV-Sheet/i.test(t.caption));
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /DV-Evol/i.test(t.caption));
    const t5 = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /DV-Inter/i.test(t.caption));
    if (!t3 || !t4 || !t5) throw new Error('DV-World Tables 3, 4, or 5 not found');

    const sheet = parseDvWorldAgentScores(t3.rows, 12);
    const evol = parseDvWorldAgentScores(t4.rows, 16);
    const inter = parseDvWorldAgentScores(t5.rows, 6);

    const rows: LeaderboardRow[] = [];
    for (const [k, s] of sheet) {
      const e = evol.get(k);
      const it = inter.get(k);
      if (!e || !it) continue;
      const overall = round((N_SHEET * s.score + N_EVOL * e.score + N_INTER * it.score) / N_TOTAL, 2);
      rows.push({
        model: s.model,
        harness: 'DV-World-Agent',
        score: overall,
        metrics: {
          dvSheet: s.score,
          dvEvol: e.score,
          dvInter: it.score,
        },
      });
    }
    return rows;
  },
};

export default board;
