import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.593.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2311.17438';

export default {
  benchmark: 'clomo',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CLOMO (ACL 2024, Tables 5 and 7), licensed under CC BY 4.0.',
  parts: {
    ses_na: { name: 'Necessary Assumption (SES-NA)', group: 'Logical Relations', unit: 'score', better: 'higher' },
    ses_sa: { name: 'Sufficient Assumption (SES-SA)', group: 'Logical Relations', unit: 'score', better: 'higher' },
    ses_s: { name: 'Strengthen (SES-S)', group: 'Logical Relations', unit: 'score', better: 'higher' },
    ses_w: { name: 'Weaken (SES-W)', group: 'Logical Relations', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall Self-Evaluation Score (SES, 0 to 1 scale) for zero-shot counterfactual argument modification from Table 5 (proprietary LLMs) and Table 7 Zero-shot section (open-weight LLMs) of the CLOMO paper (ACL 2024). Higher is better. Human performance is excluded, and undated GPT-3.5-Turbo, GPT-4, and GPT-4o checkpoints are guarded.',
  aliases: {
    'Flan-T5-Large': 'flan-t5-large',
    'Flan-T5-XXL': 'flan-t5-xxl',
    'ChatGLM2-6B': 'chatglm2-6b',
    'Baichuan2-13B-Chat': 'baichuan2-13b-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec5 = sliceBetween(text, /SES\s+SESNA\s+SESSA\s+SESS\s+SESW/i, /Table 5:/i, 2000);
    const rows: LeaderboardRow[] = [];

    for (const r of parsePdfRows(sec5, { minNums: 5, maxNums: 5, skipRe: /^Human/i })) {
      const name = r.label.replace(/\s*\([^)]+\)\s*$/, '').trim();
      const [ses, na, sa, s, w] = r.nums;
      rows.push({
        model: guardSnapshot(name),
        score: ses,
        metrics: { ses_na: na, ses_sa: sa, ses_s: s, ses_w: w },
      });
    }

    const t7Idx = text.indexOf('Table 7: Performances of smaller models');
    const sec7All = text.slice(Math.max(0, t7Idx - 2800), t7Idx);
    const zeroIdx = sec7All.lastIndexOf('Flan-T5-Large');
    const sec7Zero = zeroIdx >= 0 ? sec7All.slice(zeroIdx) : sec7All;
    for (const line of sec7Zero.split(/\r?\n/)) {
      const cleaned = line.replace(/\bZero\b/, '    ');
      const m = cleaned.match(/^\s*([A-Za-z0-9._-]+)\s*\([^)]+\)\s+\d+[MB]\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      rows.push({
        model: m[1].trim(),
        score: Number(m[2]),
        metrics: {
          ses_na: Number(m[3]),
          ses_sa: Number(m[4]),
          ses_s: Number(m[5]),
          ses_w: Number(m[6]),
        },
      });
    }

    if (rows.length !== 14) throw new Error(`clomo: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
