import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13931';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints from Table 23 of arXiv:2606.13931
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'DeepSeek-R1': { model: 'DeepSeek-R1-0528' },
  'Doubao-Seed-2.0-Pro': { model: 'Doubao-Seed-2.0-pro-0215' },
  'DeepSeek-V3.2-Thinking': { model: 'DeepSeek-V3.2', setting: 'thinking' },
  'Olmo-3-32B-Think': { model: 'OLMo-3-32B-Think' },
  'Olmo-3.1-32B-Instruct': { model: 'OLMo-3.1-32B-Instruct' },
};

const board: Leaderboard = {
  benchmark: 'dlawbench',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Overall Resolution score (0-1 scaled to %) averaging Chinese-law and U.S.-law legal consultation leaderboards from Table 4 of arXiv:2606.13931. Exact checkpoints follow Table 23. Jurisdiction-specific Resolution scores (Tables 15 and 16) are in parts and intake, reasoning, and fidelity metrics are in stats.',
  headline: 'Overall Resolution score across Chinese and U.S. legal consultations (Table 4)',
  parts: {
    chineseLaw: { name: 'Chinese law', unit: '%', better: 'higher', note: 'Resolution score on 264 Chinese legal cases (Table 15)' },
    usLaw: { name: 'U.S. law', unit: '%', better: 'higher', note: 'Resolution score on 197 U.S. legal cases (Table 16)' },
  },
  stats: {
    defaultMaxTokens: { name: 'Default runtime token limit', unit: 'tokens', note: 'Table 21 gives the protocol default. Provider decoding controls vary.' },
    judgeMaxTokens: { name: 'Judge token limit', unit: 'tokens', note: 'Table 21 specifies this limit for the evaluator.' },
    factCoverage: { name: 'Fact Coverage', unit: '%', better: 'higher', note: 'Fraction of annotated case facts elicited (Table 4)' },
    inquiry: { name: 'Inquiry', unit: '%', better: 'higher', note: 'Follow-up and verification inquiry score (Table 4)' },
    elicitation: { name: 'Elicitation', unit: '%', better: 'higher', note: 'Average of Fact Coverage and Inquiry (Table 4)' },
    factResolution: { name: 'Fact Resolution', unit: '%', better: 'higher', note: 'End-to-end fact-level legal reasoning score (Table 4)' },
    issueResolution: { name: 'Issue Resolution', unit: '%', better: 'higher', note: 'Issue-level legal analysis score (Table 4)' },
    fidelity: { name: 'Fidelity', unit: '%', better: 'higher', note: 'Claim support fidelity to consultation transcript (Table 4)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /Leaderboard ranked by Resolution/i.test(t.caption));
    if (!t4) throw new Error('dlawbench: Table 4 not found');

    const parseJurisdiction = (capRe: RegExp): Map<string, number> => {
      const m = new Map<string, number>();
      const tbl = tables.find((t) => capRe.test(t.caption));
      if (!tbl) return m;
      for (const r of tbl.rows.slice(2)) {
        const name = r[1]?.trim() ?? '';
        const res = firstNum(r[7]);
        if (name && res !== undefined) m.set(name.toLowerCase(), round(res * 100, 1));
      }
      return m;
    };

    const cnMap = parseJurisdiction(/Table\s*15\b/i);
    const usMap = parseJurisdiction(/Table\s*16\b/i);

    const runtime = tables.find((t) => /^Table 21\b.*Runtime configuration used for the reported runs/.test(t.caption));
    const limits: Record<string, number> = {};
    for (const [label, key] of [['Default max tokens', 'defaultMaxTokens'], ['Judge max tokens', 'judgeMaxTokens']]) {
      const value = runtime?.rows.find((r) => r[0] === label)?.[1] ?? '';
      if (/^\d+$/.test(value)) limits[key] = Number(value);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = r[1]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const fc = firstNum(r[2]);
      const inq = firstNum(r[3]);
      const elic = firstNum(r[4]);
      const fres = firstNum(r[5]);
      const ires = firstNum(r[6]);
      const res = firstNum(r[7]);
      const fid = firstNum(r[8]);
      if (res === undefined) continue;

      const metrics: Record<string, number> = { ...limits };
      const lk = raw.toLowerCase();
      if (cnMap.has(lk)) metrics.chineseLaw = cnMap.get(lk)!;
      if (usMap.has(lk)) metrics.usLaw = usMap.get(lk)!;
      if (fc !== undefined) metrics.factCoverage = round(fc * 100, 1);
      if (inq !== undefined) metrics.inquiry = round(inq * 100, 1);
      if (elic !== undefined) metrics.elicitation = round(elic * 100, 1);
      if (fres !== undefined) metrics.factResolution = round(fres * 100, 1);
      if (ires !== undefined) metrics.issueResolution = round(ires * 100, 1);
      if (fid !== undefined) metrics.fidelity = round(fid * 100, 1);

      const mapped = MODEL_MAP[raw];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(raw),
        setting: mapped?.setting,
        score: round(res * 100, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
