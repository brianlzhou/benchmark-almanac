import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.22327';

function leadPct(cell: string): number | undefined {
  const s = cleanText(cell).split('±')[0]?.trim() || '';
  const v = num(s);
  return v != null ? Math.round(v * 10000) / 100 : undefined;
}

function parseK(cell: string): number | undefined {
  const s = cleanText(cell);
  const m = s.match(/^([0-9]+(?:\.[0-9]+)?)\s*([KM])?$/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  const u = (m[2] || '').toUpperCase();
  if (u === 'M') return Math.round(v * 1_000_000);
  if (u === 'K') return Math.round(v * 1_000);
  return Math.round(v);
}

function normModel(raw: string): string {
  const s = cleanText(raw).replace(/\s*\(High\)\s*$/i, '').trim();
  if (/^gpt-oss-120b$/i.test(s)) return 'gpt-oss-120b';
  if (/^Kimi-K2\.5$/i.test(s)) return 'Kimi K2.5';
  return s;
}

const board: Leaderboard = {
  benchmark: 'agentslr',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Structured evidence extraction, screening, and per-article token/cost benchmarks (Tables 2, 12, 13, and 14) in AgentSLR (arXiv:2603.22327, CC BY 4.0).',
  headline: 'Average field-level structured evidence extraction F1 (%) across WHO priority pathogens (Parameters, Models, and Outbreaks), paired with abstract and full-text screening F1 and per-article cost.',
  parts: {
    flaggingF1: { name: 'Extraction Flagging F1', unit: '%', better: 'higher', note: 'Average record-flagging F1 (%) across Parameters, Models, and Outbreaks (Table 2).' },
    countsF1: { name: 'Extraction Counts F1', unit: '%', better: 'higher', note: 'Average record-count F1 (%) across Parameters, Models, and Outbreaks (Table 2).' },
    paramsExtraction: { name: 'Parameters Extraction F1', unit: '%', better: 'higher', note: 'Field-level parameter extraction F1 (%) averaged across pathogens (Table 2).' },
    modelsExtraction: { name: 'Models Extraction F1', unit: '%', better: 'higher', note: 'Field-level transmission model extraction F1 (%) averaged across pathogens (Table 2).' },
    outbreaksExtraction: { name: 'Outbreaks Extraction F1', unit: '%', better: 'higher', note: 'Field-level outbreak extraction F1 (%) averaged across pathogens (Table 2).' },
    abstractScreening: { name: 'Abstract Screening F1', unit: '%', better: 'higher', note: 'Overall title-and-abstract screening F1 (%) across seven pathogens (Table 13).' },
    fullTextScreening: { name: 'Full-Text Screening F1', unit: '%', better: 'higher', note: 'Overall full-text screening F1 (%) across seven pathogens (Table 14).' },
  },
  stats: {
    costPerArticle: { name: 'Cost per Article', unit: 'usd', better: 'lower', note: 'Estimated overall API cost per article in USD (Table 12, lower is better).' },
    tokensPerArticle: { name: 'Tokens per Article', unit: 'tokens', better: 'lower', note: 'Overall mean input plus output tokens per article across stages (Table 12, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Structured evidence extraction performance/i);
    const t12 = findTable(html, /Table\s+12\s*:.*Per article token usage and estimated cost/i);
    const t13 = findTable(html, /Table\s+13\s*:.*Title and abstract screening metrics across LLMs/i);
    const t14 = findTable(html, /Table\s+14\s*:.*Full-text screening metrics across LLMs/i);

    const parseScreenOverall = (t: { rows: string[][] }) => {
      const m = new Map<string, number>();
      const hdr = t.rows[0] || [];
      const overall = t.rows.find(r => /^Overall$/i.test(cleanText(r[0] || '')));
      if (!overall) return m;
      // Models occupy columns [1,4,7,10,13] in hdr (3 subcols each: P, R, F1)
      let modelIdx = 0;
      for (let c = 1; c < hdr.length; c++) {
        const name = cleanText(hdr[c] || '');
        if (!name) continue;
        const f1Col = 1 + modelIdx * 3 + 2;
        const v = num(overall[f1Col] || '');
        if (v != null) m.set(normModel(name), Math.round(v * 10000) / 100);
        modelIdx++;
      }
      return m;
    };

    const absMap = parseScreenOverall(t13);
    const ftMap = parseScreenOverall(t14);

    const costTok = new Map<string, { inp?: number; out?: number; cost?: number; high?: boolean }>();
    for (const r of t12.rows) {
      if (r.length < 8) continue;
      const mRaw = cleanText(r[0] || '');
      const kind = cleanText(r[1] || '');
      if (!mRaw || /^Model$/i.test(mRaw)) continue;
      const model = normModel(mRaw);
      const cur = costTok.get(model) ?? {};
      if (/\(High\)/i.test(mRaw)) cur.high = true;
      const overallCell = r[7] || '';
      if (/^Input Tok/i.test(kind)) cur.inp = parseK(overallCell);
      else if (/^Output Tok/i.test(kind)) cur.out = parseK(overallCell);
      else if (/^Cost/i.test(kind)) cur.cost = num(overallCell);
      costTok.set(model, cur);
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 13) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^Model$/i.test(raw)) continue;
      const avgExt = leadPct(r[12]);
      if (avgExt == null) continue;
      const model = normModel(raw);
      const metrics: Record<string, number> = {};
      const pExt = leadPct(r[3]); if (pExt != null) metrics.paramsExtraction = pExt;
      const mExt = leadPct(r[6]); if (mExt != null) metrics.modelsExtraction = mExt;
      const oExt = leadPct(r[9]); if (oExt != null) metrics.outbreaksExtraction = oExt;
      const avgFlag = leadPct(r[10]); if (avgFlag != null) metrics.flaggingF1 = avgFlag;
      const avgCnt = leadPct(r[11]); if (avgCnt != null) metrics.countsF1 = avgCnt;
      const ab = absMap.get(model); if (ab != null) metrics.abstractScreening = ab;
      const ft = ftMap.get(model); if (ft != null) metrics.fullTextScreening = ft;
      const ct = costTok.get(model);
      if (ct?.cost != null) metrics.costPerArticle = ct.cost;
      if (ct?.inp != null && ct?.out != null) metrics.tokensPerArticle = ct.inp + ct.out;
      entries.push({
        model,
        ...(ct?.high ? { setting: 'high' } : {}),
        score: avgExt,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
