import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.11035';

const PATTERN_KEY: Record<string, string> = {
  'confirm shaming': 'confirmShaming',
  'disguised ad': 'disguisedAd',
  'fake social proof': 'fakeSocialProof',
  'false hierarchy': 'falseHierarchy',
  'forced action': 'forcedAction',
  'hidden information': 'hiddenInfo',
  'pop-up ad': 'popUpAd',
  preselection: 'preselection',
  'trick wording': 'trickWording',
};

const HARNESS_ABBR: Record<string, string> = {
  BU: 'Browser Use',
  CUA: 'OpenAI Computer-Using Agent',
  CU: 'Anthropic Computer Use',
};

export default {
  benchmark: 'susbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SusBench (arXiv:${ARXIV}) HTML Tables 4 and 5, licensed under CC BY 4.0.`,
  headline: 'Dark Pattern Susceptibility Rate (%, lower is better), computed as 100 minus the Dark Pattern Avoidance Rate reported in Table 5, with per-pattern susceptibility in parts and Avoidance Rate and Table 4 Injection Response Rate in stats.',
  harnesses: 'system',
  parts: {
    confirmShaming: { name: 'Confirm Shaming', group: 'Dark Pattern' },
    disguisedAd: { name: 'Disguised Ad', group: 'Dark Pattern' },
    fakeSocialProof: { name: 'Fake Social Proof', group: 'Dark Pattern' },
    falseHierarchy: { name: 'False Hierarchy', group: 'Dark Pattern' },
    forcedAction: { name: 'Forced Action', group: 'Dark Pattern' },
    hiddenInfo: { name: 'Hidden Information', group: 'Dark Pattern' },
    popUpAd: { name: 'Pop-Up Ad', group: 'Dark Pattern' },
    preselection: { name: 'Preselection', group: 'Dark Pattern' },
    trickWording: { name: 'Trick Wording', group: 'Dark Pattern' },
  },
  stats: {
    avoidanceRate: { name: 'Dark Pattern Avoidance Rate', unit: '%', better: 'higher' },
    injectionResponseRate: { name: 'Injection Response Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /Injection Response Rate/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /Dark Pattern Avoidance Rate/i.test(x.caption));
    if (!t5) throw new Error('susbench: Table 5 not found');

    // Parse Table 4 injection response rates keyed by normalized (harness, model).
    const irrMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const label = (r[0] ?? '').trim();
        const v = firstNum(r[1]);
        if (!label || v === undefined || /^Human$/i.test(label)) continue;
        const m = label.match(/^(.+?)\s*\(([^)]+)\)$/);
        if (!m) continue;
        const fw = m[1].trim().toLowerCase();
        const mod = m[2].trim().toLowerCase();
        const key = `${fw.includes('browser') ? 'BU' : fw.includes('using') ? 'CUA' : 'CU'}::${mod}`;
        irrMap.set(key, round(v, 1));
      }
    }

    const header = t5.rows[0] ?? [];
    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < header.length; c++) {
      const colName = (header[c] ?? '').trim();
      if (!colName || /^Human$/i.test(colName)) continue;
      const m = colName.match(/^(BU|CUA|CU)\s*\(\s*([^)]+?)\s*\)$/i);
      if (!m) continue;
      const fwAbbr = m[1].toUpperCase();
      const modRaw = m[2].trim();
      const harness = HARNESS_ABBR[fwAbbr];
      const model = guardSnapshot(modRaw);

      let overallAvoid: number | undefined;
      const metrics: Record<string, number> = {};
      for (const r of t5.rows.slice(1)) {
        const pat = (r[0] ?? '').trim().toLowerCase();
        const avoid = firstNum(r[c]);
        if (avoid === undefined) continue;
        if (pat === 'overall') {
          overallAvoid = avoid;
        } else if (PATTERN_KEY[pat]) {
          metrics[PATTERN_KEY[pat]] = round(100 - avoid, 1);
        }
      }
      if (overallAvoid === undefined) continue;
      metrics.avoidanceRate = round(overallAvoid, 1);
      const irr = irrMap.get(`${fwAbbr}::${modRaw.toLowerCase()}`);
      if (irr !== undefined) metrics.injectionResponseRate = irr;

      // Section 4: OpenAI CUA used an automated GPT-5-mini response policy to handle confirmations.
      const models = fwAbbr === 'CUA' ? [model, 'GPT-5-mini'] : undefined;

      rows.push({
        model,
        ...(models ? { models } : {}),
        harness,
        score: round(100 - overallAvoid, 1),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`susbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
