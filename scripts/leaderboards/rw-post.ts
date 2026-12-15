import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.22933';

// Section IV explicitly specifies open-source LVLMs as 7B-scale (LLaVA-1.5-7B and Qwen2-VL-7B-Instruct).
function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Qwen2-VL-Chat$/i.test(s)) return 'Qwen2-VL-7B-Instruct';
  if (/^LLaVA-1\.5$/i.test(s)) return 'LLaVA-v1.5-7B';
  if (/^GPT-4o-mini$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  return s;
}

export default {
  benchmark: 'rw-post',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RW-Post / AgentFact (arXiv:${ARXIV}, Table IV), licensed under CC BY 4.0.`,
  parts: {
    closedBookTi: { name: 'Closed-Book (T+I) Macro-F1', group: 'Regimes', unit: '%', better: 'higher' },
  },
  stats: {
    weightedF1: { name: 'Weighted F1 (T+I+E)', unit: '%', better: 'higher' },
    accuracy: { name: 'Accuracy (T+I+E)', unit: '%', better: 'higher' },
    fsr: { name: 'Format Success Rate (FSR)', unit: '%', better: 'higher' },
  },
  headline:
    'Multimodal evidence-bounded (T+I+E) Macro-F1 (%) on RW-Post real-world social-media fact-checking in Table IV of arXiv:2512.22933, with closed-book multimodal (T+I) Macro-F1 in parts and Weighted-F1, Accuracy, and Format Success Rate in stats. Higher is better. Text-only (T and T+E) ablations are excluded, 7B open-source checkpoints follow Section IV, and undated GPT-4o-mini is guarded.',
  aliases: {
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /FSR \(%\)/i.test(r.join(' ')) && /Macro-F1/i.test(r.join(' '))),
    );
    if (!t) throw new Error('rw-post: Table IV not found');

    type Rec = { tieMacro?: number; tiMacro?: number; wf1?: number; acc?: number; fsr?: number };
    const byModel = new Map<string, Rec>();
    for (const r of t.rows.slice(1)) {
      if (r.length < 7) continue;
      const raw = cleanLtxCell(r[1]);
      const setting = cleanLtxCell(r[2]);
      if (!raw || (setting !== 'T+I' && setting !== 'T+I+E')) continue;
      const macro = firstNum(r[3]);
      const wf1 = firstNum(r[4]);
      const acc = firstNum(r[5]);
      const fsr = firstNum(r[6]);
      if (macro === undefined || wf1 === undefined || acc === undefined || fsr === undefined) continue;
      const model = mapModel(raw);
      const rec = byModel.get(model) ?? {};
      if (setting === 'T+I') {
        rec.tiMacro = macro;
      } else {
        rec.tieMacro = macro;
        rec.wf1 = wf1;
        rec.acc = acc;
        rec.fsr = fsr;
      }
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.tieMacro === undefined || rec.tiMacro === undefined) continue;
      rows.push({
        model,
        score: rec.tieMacro,
        metrics: {
          closedBookTi: rec.tiMacro,
          weightedF1: rec.wf1!,
          accuracy: rec.acc!,
          fsr: rec.fsr!,
        },
      });
    }
    if (rows.length !== 3) throw new Error(`rw-post: expected 3 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
