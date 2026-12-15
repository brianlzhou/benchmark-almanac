import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2611.20488';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'evident-gui',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from EVIDENT (arXiv:2611.20488, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    en_gsr: { name: 'English Grounded Success Rate (GSR)', group: 'GSR', unit: '%', better: 'higher' },
    ko_gsr: { name: 'Korean Grounded Success Rate (GSR)', group: 'GSR', unit: '%', better: 'higher' },
  },
  stats: {
    en_tsr: { name: 'English Task Success Rate (TSR)', unit: '%', better: 'higher' },
    ko_tsr: { name: 'Korean Task Success Rate (TSR)', unit: '%', better: 'higher' },
    en_esr: { name: 'English Evidence Success Rate (ESR)', unit: '%', better: 'higher' },
    ko_esr: { name: 'Korean Evidence Success Rate (ESR)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Overall Grounded Success Rate (GSR, %) averaged across English and Korean web trajectories in Table 2 of EVIDENT (arXiv:2611.20488). Higher is better. Appendix A.2 specifies gemini-3-flash-preview for Gemini CUA, gpt-5.4 for GPT CUA, and claude-opus-4-7 for Claude CUA alongside microsoft/Fara-7B, ByteDance-Seed/UI-TARS-1.5-7B, and allenai/MolmoWeb-8B-Native.',
  aliases: {
    'Gemini CUA': 'gemini-3-flash',
    'Claude CUA': 'claude-opus-4-7',
    'GPT CUA': 'gpt-5-4',
    'MolmoWeb-8B-Native': 'molmoweb-8b',
    'Fara-7B': 'fara-7b',
    'UI-TARS-1.5-7B': 'ui-tars-1-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => r.some((c) => c === 'MolmoWeb-8B-Native')),
    );
    if (!tbl) throw new Error('evident-gui: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let inOverall = false;
    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (/^Overall$/i.test(c0)) {
        inOverall = true;
      } else if (/^(Contextual Inference|Semantic Grounding|Visual Grounding)$/i.test(c0)) {
        inOverall = false;
        break;
      }
      if (!inOverall) continue;

      const model = /^Overall$/i.test(c0) || !c0 ? c1 : c0;
      const numStart = /^Overall$/i.test(c0) || !c0 ? 2 : 1;
      if (!model || isRefRow(model)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 6) continue;
      const [enTsr, enEsr, enGsr, koTsr, koEsr, koGsr] = nums;
      rows.push({
        model,
        score: round((enGsr + koGsr) / 2, 2),
        metrics: {
          en_gsr: enGsr,
          ko_gsr: koGsr,
          en_tsr: enTsr,
          ko_tsr: koTsr,
          en_esr: enEsr,
          ko_esr: koEsr,
        },
      });
    }
    if (rows.length !== 6) throw new Error(`evident-gui: expected 6 Overall rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
