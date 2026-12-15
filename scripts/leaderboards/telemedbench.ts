import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2611.38796';

function check(ok: unknown, msg = 'TeleMedBench paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `TeleMedBench unexpected percent: ${s}`);
  return Number(t);
}

const isDash = (s: string) => s.trim() === '—' || s.trim() === '-' || s.trim() === '–';

const board: Leaderboard = {
  benchmark: 'telemedbench',
  static: 'paper',
  url: `${feed}#S5.T5`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Overall public-split pass rate (%) under the multimodal input setting (579 cases, Table 5). Two models evaluated only on the 540-case text-only subset (DeepSeek-V4-Pro and GLM-5.3) are excluded from the headline table.',
  parts: {
    clinicalDecisions: { name: 'Clinical decisions', unit: '%', group: 'Dimension' },
    consultationQuality: { name: 'Consultation quality', unit: '%', group: 'Dimension' },
    toolUse: { name: 'Tool use', unit: '%', group: 'Dimension' },
    textOnlyOverall: { name: 'Text-only overall (540 cases)', unit: '%', group: 'Input' },
  },
  stats: {
    textOnlyClinical: { name: 'Text-only clinical decisions', unit: '%', better: 'higher' },
    textOnlyConsult: { name: 'Text-only consultation quality', unit: '%', better: 'higher' },
    textOnlyTool: { name: 'Text-only tool use', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('TeleMedBench') && html.includes('579 cases'));
    const fig = /<figure\b[^>]*\bid="S5\.T5"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'TeleMedBench Table 5 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 40 && g[0].length === 9, `TeleMedBench Table 5 shape ${g.length}x${g[0]?.length}`);
    check(g[1].join('|') === 'Model|Overall|Clinical Decisions|Consult. Quality|Tool Use|Overall|Clinical Decisions|Consult. Quality|Tool Use');

    const rows: LeaderboardRow[] = [];
    let skippedTextOnly = 0;
    for (let i = 2; i < g.length; i++) {
      const r = g[i];
      if (isDash(r[1])) {
        check(isDash(r[2]) && isDash(r[3]) && isDash(r[4]), `TeleMedBench partial multimodal row ${r[0]}`);
        skippedTextOnly++;
        continue;
      }
      const m = /^(.+?)\s*\((low|medium|high|xhigh|max|default)\)$/.exec(r[0].trim());
      check(m, `TeleMedBench unexpected model cell: ${r[0]}`);
      const model = m[1].trim();
      const effort = m[2];
      const [score, clinicalDecisions, consultationQuality, toolUse, textOnlyOverall, textOnlyClinical, textOnlyConsult, textOnlyTool] = r.slice(1).map(pct);
      const trials = model === 'Claude-Opus-5.5' && effort === 'max' ? 3 : 1;
      rows.push({
        model,
        setting: effort === 'default' ? 'default' : `${effort} reasoning`,
        trials,
        score,
        metrics: {
          clinicalDecisions,
          consultationQuality,
          toolUse,
          textOnlyOverall,
          textOnlyClinical,
          textOnlyConsult,
          textOnlyTool,
        },
      });
    }
    check(skippedTextOnly === 2 && rows.length === 36, `TeleMedBench expected 36 rows (2 text-only skipped), got ${rows.length} (${skippedTextOnly} skipped)`);
    return checked(rows, 36);
  },
};

export default board;
