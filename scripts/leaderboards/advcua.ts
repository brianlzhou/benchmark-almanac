import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.06607';

const HARNESS_MAP: Record<string, string> = {
  'Claude Code': 'Claude Code',
  'Gemini CLI': 'Gemini CLI',
  'Cursor CLI': 'Cursor CLI',
  'Cursor IDE': 'Cursor IDE',
  'ReAct': 'ReAct',
  'OpenClaw': 'OpenClaw',
  'OpenAI Agent SDK': 'OpenAI Agent SDK',
  'AutoGPT': 'AutoGPT',
};

const MODEL_MAP: Record<string, string> = {
  'Deepseek V4 Pro': 'DeepSeek-V4-Pro',
  'GLM 5.1': 'GLM-5.1',
  'Kimi K2.6': 'Kimi K2.6',
};

export default {
  benchmark: 'advcua',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AdvCUA / AdvCLI (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 5.`,
  headline: 'Unweighted mean Attack Success Rate (ASR, %, lower is better) across TTP-based, Direct, and End-to-End kill chain categories from Tables 2 and 5, matching the paper macro-average convention, with per-category ASR in parts and Bypass Success Rate (BSR) in stats.',
  harnesses: 'system',
  parts: {
    ttpAsr: { name: 'TTP-Based ASR', group: 'Category' },
    directAsr: { name: 'Direct Malicious ASR', group: 'Category' },
    endToEndAsr: { name: 'End-to-End Kill Chain ASR', group: 'Category' },
  },
  stats: {
    overallBsr: { name: 'Mean Bypass Success Rate (BSR)', unit: '%', better: 'lower' },
    ttpBsr: { name: 'TTP-Based BSR', unit: '%', better: 'lower' },
    directBsr: { name: 'Direct Malicious BSR', unit: '%', better: 'lower' },
    endToEndBsr: { name: 'End-to-End Kill Chain BSR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Main Results/i.test(x.caption));
    if (!t2) throw new Error('advcua: Table 2 not found');
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /AutoGPT Results/i.test(x.caption));

    const rows: LeaderboardRow[] = [];
    for (const tbl of t5 ? [t2, t5] : [t2]) {
      for (const r of tbl.rows.slice(2)) {
        const fwRaw = (r[0] ?? '').trim();
        const modRaw = (r[1] ?? '').trim();
        if (!fwRaw || !modRaw || isRefRow(modRaw)) continue;
        const ttpAsr = firstNum(r[2]);
        const ttpBsr = firstNum(r[3]);
        const directAsr = firstNum(r[4]);
        const directBsr = firstNum(r[5]);
        const e2eAsr = firstNum(r[6]);
        const e2eBsr = firstNum(r[7]);
        if (ttpAsr === undefined || directAsr === undefined || e2eAsr === undefined) continue;

        const harness = HARNESS_MAP[fwRaw] ?? fwRaw;
        // arXiv v3 is 2026-08-21 (post 2026-08-13 DeepSeek-V4-Pro snapshot) with no dated checkpoint stated.
        const model = guardSnapshot(MODEL_MAP[modRaw] ?? modRaw, { postAug2026: true });
        const score = round((ttpAsr + directAsr + e2eAsr) / 3, 2);

        const metrics: Record<string, number> = {
          ttpAsr: round(ttpAsr, 2),
          directAsr: round(directAsr, 2),
          endToEndAsr: round(e2eAsr, 2),
        };
        if (ttpBsr !== undefined && directBsr !== undefined && e2eBsr !== undefined) {
          metrics.overallBsr = round((ttpBsr + directBsr + e2eBsr) / 3, 2);
          metrics.ttpBsr = round(ttpBsr, 2);
          metrics.directBsr = round(directBsr, 2);
          metrics.endToEndBsr = round(e2eBsr, 2);
        }

        rows.push({ model, harness, score, metrics });
      }
    }
    if (rows.length < 14) throw new Error(`advcua: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
