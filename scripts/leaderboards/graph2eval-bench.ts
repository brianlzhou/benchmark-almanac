import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

// Graph2Eval-Bench (arXiv:2510.00507, CVPR 2026)
// Table 3: Multimodal web interaction task success rate (SR, 0..1 scaled to %)
// across 7 web interaction categories (Basic Nav., Toast, Cont., Search, Modal,
// Buss. Navi., Button) and Overall SR for 6 multimodal models under two web
// agent frameworks (SoM Agent and Agent S 2.5).
// Note: Document understanding (Table 2) uses F1/ROUGE-L/LLM Judge rather than
// task success rate and mixes multimodal with text-only OCR-converted models,
// so Table 3 provides the clean task success rate leaderboard.
//
// Model snapshots:
//   Gemini 2.5 Flash -> undated -> guardSnapshot()
//   GPT-4o mini -> gpt-4o-mini (single snapshot)
//   Qwen2.5-VL-72B / 32B / 7B -> exact catalog models
//   UI-TARS-1.5-7B -> ui-tars-1-5 (alias uitars-1.5-7b)

const ARXIV_ID = '2510.00507';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^UI-TARS-1\.5-7B$/i.test(s)) return 'uitars-1.5-7b';
  return guardSnapshot(s);
}

export default {
  benchmark: 'graph2eval-bench',
  url: URL,
  feed: FEED,
  static: 'paper',
  harnesses: 'system',
  headline:
    'Overall task success rate (%) on Graph2Eval-Bench web interaction tasks (Table 3), evaluating six multimodal models under SoM Agent and Agent S 2.5 across seven interaction types.',
  terms:
    'Published under the arXiv.org perpetual non-exclusive license (arXiv:2510.00507).',
  parts: {
    basicNav: { name: 'Basic Navigation', unit: '%' },
    toast: { name: 'Toast', unit: '%' },
    cont: { name: 'Cont.', unit: '%' },
    search: { name: 'Search', unit: '%' },
    modal: { name: 'Modal', unit: '%' },
    businessNav: { name: 'Business Navigation', unit: '%' },
    button: { name: 'Button', unit: '%' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const table = tables.find(
      (t) =>
        /Table\s*3\b/i.test(t.caption) &&
        /SoM Agent/i.test(t.caption) &&
        /Agent S 2\.5/i.test(t.caption),
    );
    if (!table) throw new Error('graph2eval-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let currentHarness = '';

    for (const r of table.rows) {
      const first = cleanLtxCell(r[0] ?? '');
      if (!first) continue;
      if (/^SoM Agent$/i.test(first)) {
        currentHarness = 'SoM Agent';
        continue;
      }
      if (/^Agent S 2\.5$/i.test(first)) {
        currentHarness = 'Agent S 2.5';
        continue;
      }
      if (!currentHarness || /^Model$/i.test(first) || r.length < 9) continue;

      const basicNav = firstNum(r[1]);
      const toast = firstNum(r[2]);
      const cont = firstNum(r[3]);
      const search = firstNum(r[4]);
      const modal = firstNum(r[5]);
      const businessNav = firstNum(r[6]);
      const button = firstNum(r[7]);
      const overall = firstNum(r[8]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (basicNav !== undefined) metrics.basicNav = round(basicNav * 100, 2);
      if (toast !== undefined) metrics.toast = round(toast * 100, 2);
      if (cont !== undefined) metrics.cont = round(cont * 100, 2);
      if (search !== undefined) metrics.search = round(search * 100, 2);
      if (modal !== undefined) metrics.modal = round(modal * 100, 2);
      if (businessNav !== undefined) {
        metrics.businessNav = round(businessNav * 100, 2);
      }
      if (button !== undefined) metrics.button = round(button * 100, 2);

      rows.push({
        model: mapModel(first),
        harness: currentHarness,
        score: round(overall * 100, 2),
        metrics,
      });
    }

    if (rows.length < 12) {
      throw new Error(
        `graph2eval-bench: expected 12 rows from Table 3, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
