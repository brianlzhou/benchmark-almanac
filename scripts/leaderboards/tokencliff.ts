// TokenCliff (EMNLP 2026) evaluates multi-turn agent task success under five episode output-token budgets (200 to 8,192 tokens).
// Tables 2, 4, 7, and 11 report per-budget success rates (B1-B5), unnormalized log-budget AUC (Alog), budget elasticity (epsilon), and Cliff Index.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const URL = 'https://aclanthology.org/2026.emnlp-main.410/';
const FEED = 'https://aclanthology.org/2026.emnlp-main.410.pdf';

function normalizeName(raw: string): string {
  const s = raw.trim();
  if (/^Gemini-3\.1-FL$/i.test(s)) return 'Gemini-3.1-Flash-Lite';
  return s;
}

const NO_THINKING = new Set(['Qwen3.5-35B', 'Qwen3.5-397B', 'Qwen3.6-Flash', 'Qwen3.6-Plus']);

const board: Leaderboard = {
  benchmark: 'tokencliff',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'TokenCliff (EMNLP 2026), Tables 2, 4, 7, and 11. ACL Anthology, CC BY 4.0.',
  headline: 'Unnormalized log-budget AUC task success rate (Alog, %) across five episode output-token budgets from 200 to 8,192 tokens on 660 multi-turn agent tasks (Table 2).',
  parts: {
    b1: { name: 'B1 (200 tokens)', group: 'Budget', unit: '%', better: 'higher' },
    b2: { name: 'B2 (500 tokens)', group: 'Budget', unit: '%', better: 'higher' },
    b3: { name: 'B3 (1.5K tokens)', group: 'Budget', unit: '%', better: 'higher' },
    b4: { name: 'B4 (4K tokens)', group: 'Budget', unit: '%', better: 'higher' },
    b5: { name: 'B5 (8K tokens)', group: 'Budget', unit: '%', better: 'higher' },
  },
  stats: {
    elasticity: { name: 'Budget elasticity (epsilon)', unit: '%', better: 'higher', note: 'Peak-normalized log-budget AUC measuring relative retention across B1 to B5.' },
    cliffIndex: { name: 'Cliff index', unit: '%', better: 'lower', note: 'Largest single-step success rate drop between adjacent token budgets.' },
    elasticityData: { name: 'Data transformation elasticity', unit: '%', better: 'higher' },
    elasticityFile: { name: 'File operations elasticity', unit: '%', better: 'higher' },
    elasticityTool: { name: 'Tool use elasticity', unit: '%', better: 'higher' },
    elasticityPlan: { name: 'Planning elasticity', unit: '%', better: 'higher' },
    elasticityMulti: { name: 'Multi-step elasticity', unit: '%', better: 'higher' },
    elasticityStrict: { name: 'Strict no-SUBMIT elasticity', unit: '%', better: 'higher', note: 'Budget elasticity under strict SUBMIT-marker scoring (Table 11).' },
    cliffStrict: { name: 'Strict no-SUBMIT cliff index', unit: '%', better: 'lower', note: 'Cliff index under strict SUBMIT-marker scoring (Table 11).' },
  },
  async fetch() {
    const text = await pdfText(FEED);

    // Table 4 (right column): per-domain epsilon across Data, File, Tool, Plan, Multi.
    const t4 = sliceBetween(text, /Model\s+Data\s+File\s+Tool\s+Plan\s+Multi/i, /Table 4:/i, 4000);
    const domainEps = new Map<string, number[]>();
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(
        /(Gemini-3\.1-FL|Gemini-3\.1-Flash-Lite|Qwen2\.5-72B|GPT-4o-mini|Claude-Haiku-4\.5|Qwen2\.5-7B|Qwen3\.6-Flash|Qwen3\.5-35B|Qwen3\.6-Plus|Qwen3\.5-397B|DeepSeek-V3)\s+(\.\d+)\s+(\.\d+)\s+(\.\d+)\s+(\.\d+)\s+(\.\d+)/,
      );
      if (!m) continue;
      const key = normalizeName(m[1]);
      domainEps.set(key, [m[2], m[3], m[4], m[5], m[6]].map((v) => round(Number(v) * 100, 1)));
    }

    // Table 11 (left column): strict no-SUBMIT scoring robustness.
    const t11 = sliceBetween(text, /Model\s+εmain\s+εstrict\s+Cliffstrict/i, /Table 11:/i, 4000);
    const strictMap = new Map<string, { eps: number; cliff: number }>();
    for (const line of t11.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(Gemini-3\.1-FL|Gemini-3\.1-Flash-Lite|Qwen2\.5-72B|GPT-4o-mini|Claude-Haiku-4\.5|Qwen2\.5-7B|Qwen3\.6-Flash|Qwen3\.5-35B|Qwen3\.6-Plus|Qwen3\.5-397B|DeepSeek-V3)\s+(\.\d+)\s+(\.\d+)\s+(\.\d+)/,
      );
      if (!m) continue;
      strictMap.set(normalizeName(m[1]), {
        eps: round(Number(m[3]) * 100, 1),
        cliff: round(Number(m[4]) * 100, 1),
      });
    }

    // Table 2: main budget-response table (10 models, B1..B5, epsilon, Alog, Cliff, Cliff Loc.).
    const t2 = sliceBetween(text, /Success Rate by Budget Level/i, /Table 2:/i, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z0-9.\-]+)\s+(0?\.\d+)\s+(0?\.\d+)\s+(0?\.\d+)\s+(0?\.\d+)\s+(0?\.\d+)\s+(0?\.\d+)\s+(0?\.\d+)\s+(0?\.\d+)\s+B\d→B\d\s*$/,
      );
      if (!m) continue;
      const name = normalizeName(m[1]);
      const [b1, b2, b3, b4, b5, eps, alog, cliff] = m.slice(2, 10).map((v) => round(Number(v) * 100, 1));
      const metrics: Record<string, number> = {
        b1,
        b2,
        b3,
        b4,
        b5,
        elasticity: eps,
        cliffIndex: cliff,
      };
      const dom = domainEps.get(name);
      if (dom) {
        metrics.elasticityData = dom[0];
        metrics.elasticityFile = dom[1];
        metrics.elasticityTool = dom[2];
        metrics.elasticityPlan = dom[3];
        metrics.elasticityMulti = dom[4];
      }
      const st = strictMap.get(name);
      if (st) {
        metrics.elasticityStrict = st.eps;
        metrics.cliffStrict = st.cliff;
      }
      rows.push({
        model: guardSnapshot(name),
        score: alog,
        setting: NO_THINKING.has(name) ? 'no thinking' : undefined,
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`tokencliff: expected 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
