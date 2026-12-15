// SciExplore evaluates autonomous scientific information-seeking across 103 expert-designed tasks
// spanning four task families (T1-T4). Table 3 reports task and overall accuracy for foundation
// LLMs, LLMs with search tools, and specialized deep research agents. Table 4 reports T4 schema
// formatting accuracy and primary key recall.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1117.pdf';

function resolveRowIdentity(rawName: string): { model: string; setting?: string } {
  const s = cleanCell(rawName);
  const withSearch = /\s+w\/\s*search$/i.test(s);
  const base = s.replace(/\s+w\/\s*search$/i, '').trim();
  let model = base;
  if (base === 'GPT-5.1') model = 'gpt-5.1-2025-11-13';
  else if (base === 'Gemini-3-Pro') model = 'gemini-3-pro-preview';
  else if (base === 'Gemini-2.5-Pro') model = guardSnapshot('Gemini 2.5 Pro');
  else if (base === 'OpenAI Deep Research') model = 'OpenAI Deep Research';
  else if (base === 'Gemini Deep Research') model = 'Gemini Deep Research (deep-research-pro-preview-12-25)';
  else model = guardSnapshot(base);
  return withSearch ? { model, setting: 'With search' } : { model };
}

function normalizeT4Key(rawName: string): string {
  const s = cleanCell(rawName);
  const aliases: Record<string, string> = {
    'Qwen2.5-72B-Inst': 'Qwen2.5-72B-Instruct',
    'Qwen3-30B-Think': 'Qwen3-30B-A3B-Thinking',
    'Qwen3-235B-Think': 'Qwen3-235B-A22B-Thinking',
    'Tongyi-DeepRes-30B': 'Tongyi-DeepResearch-30B-A3B',
  };
  return aliases[s] ?? s;
}

const board: Leaderboard = {
  benchmark: 'sciexplore',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1117/',
  feed: FEED,
  terms: 'Tables 3, 4, and 5 from the SciExplore ACL 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  parts: {
    t1: { name: 'Scientific Database Navigation (T1)', unit: '%', better: 'higher' },
    t2: { name: 'Ambiguous Literature Retrieval (T2)', unit: '%', better: 'higher' },
    t3: { name: 'Missing Reference Completion (T3)', unit: '%', better: 'higher' },
    t4Item: { name: 'Structured Knowledge Synthesis Item (T4)', unit: '%', better: 'higher' },
    t4Row: { name: 'Structured Knowledge Synthesis Row (T4)', unit: '%', better: 'higher' },
  },
  stats: {
    t4FormatAcc: { name: 'T4 formatting accuracy', unit: '%', better: 'higher', note: 'Percentage of T4 synthesis outputs complying with the required table schema.' },
    t4PkRecall: { name: 'T4 primary key recall', unit: '%', better: 'higher', note: 'Primary key entity recall on T4 cross-source structured synthesis tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t3 = sliceBetween(text, /Table 3:\s*Main results on the S CI E XPLORE/, /form open-source models|Figure 3:/, 4500);
    const t4 = sliceBetween(text, /Table 4:\s*T4 formatting accuracy/, /from multiple sources|5\s+Analysis/, 3000);

    // Parse Table 4 (two-column layout; left side has the table, with two wrapped rows Qwen3-235B-Think / GPT-5.1)
    const t4Map = new Map<string, { t4FormatAcc: number; t4PkRecall: number }>();
    const t4Lines = t4.split(/\r?\n/).map((l) => l.slice(0, 58));
    for (let i = 0; i < t4Lines.length; i++) {
      const m = t4Lines[i].match(/^\s*([A-Za-z][A-Za-z0-9.\- /]+?)\s{2,}(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/);
      if (m) {
        t4Map.set(normalizeT4Key(m[1]), { t4FormatAcc: round(Number(m[2]), 2), t4PkRecall: round(Number(m[3]), 2) });
        continue;
      }
      // Handle wrapped consecutive label lines followed by consecutive single-number lines in pdftotext layout
      const labelOnly = t4Lines[i].match(/^\s*(Qwen3-235B-Think|GPT-5\.1)\s*$/);
      if (labelOnly && i + 5 < t4Lines.length && /^\s*GPT-5\.1\s*$/.test(t4Lines[i + 1])) {
        const vals = [t4Lines[i + 2], t4Lines[i + 3], t4Lines[i + 4], t4Lines[i + 5]].map((s) => Number(s.trim()));
        if (vals.every(Number.isFinite)) {
          t4Map.set(normalizeT4Key('Qwen3-235B-Think'), { t4FormatAcc: round(vals[0], 2), t4PkRecall: round(vals[2], 2) });
          t4Map.set(normalizeT4Key('GPT-5.1'), { t4FormatAcc: round(vals[1], 2), t4PkRecall: round(vals[3], 2) });
          i += 5;
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- /]+?)\s+(?:Open-Source|Closed-Source)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      const { model, setting } = resolveRowIdentity(rawName);
      const t4Extra = t4Map.get(rawName);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(Number(m[7]), 2),
        metrics: {
          t1: round(Number(m[2]), 2),
          t2: round(Number(m[3]), 2),
          t3: round(Number(m[4]), 2),
          t4Item: round(Number(m[5]), 2),
          t4Row: round(Number(m[6]), 2),
          ...(t4Extra ?? {}),
        },
      });
    }

    if (rows.length < 13) throw new Error(`SciExplore: expected 13 rows in Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
