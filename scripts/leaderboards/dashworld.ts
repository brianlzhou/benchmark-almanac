import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.17885';

function check(ok: unknown, msg = 'DashWorld paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pair(cell: string): [number | null, number | null] {
  const parts = cell.split('/').map((s) => s.trim());
  check(parts.length === 2, `DashWorld expected N / R pair: ${cell}`);
  return parts.map((p) => {
    if (p === '–' || p === '-') return null;
    check(/^\d+(?:\.\d+)?$/.test(p), `DashWorld unexpected number: ${p}`);
    return Number(p);
  }) as [number | null, number | null];
}

const board: Leaderboard = {
  benchmark: 'dashworld',
  static: 'paper',
  url: `${feed}#A15.T12`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Plain mean of the four VLM task scores in Tables 12 and 13 (Pick the Future, Pick the Action, Describe the Future change-fact satisfaction, and Describe the Action validity), as the paper reports no single combined score.',
  parts: {
    pickFuture: { name: 'Pick the Future', unit: '%', group: 'Multiple choice', note: '71 four-choice questions.' },
    pickAction: { name: 'Pick the Action', unit: '%', group: 'Multiple choice', note: '475 four-choice questions.' },
    describeFuture: { name: 'Describe the Future (satisfaction)', unit: '%', group: 'Free-form', note: 'Share of 622 change facts satisfied.' },
    describeAction: { name: 'Describe the Action (validity)', unit: '%', group: 'Free-form', note: 'Valid share over 209 changed transitions.' },
  },
  stats: {
    dtfElement: { name: 'Describe the Future (element facts)', unit: '%', better: 'higher', note: '233 element change facts.' },
    dtfText: { name: 'Describe the Future (text facts)', unit: '%', better: 'higher', note: '389 text change facts.' },
    dtfContradicted: { name: 'Describe the Future (contradicted)', unit: '%', better: 'lower' },
    dtfPreservationContradicted: { name: 'Preservation facts contradicted', unit: '%', better: 'lower', note: 'Share of 396 preservation facts.' },
    dtfCompleteness: { name: 'Describe the Future (completeness)', unit: '%', better: 'higher' },
    dtfNoOp: { name: 'Describe the Future no-ops recognized', unit: 'count', better: 'higher', note: 'Out of 9 no-op transitions.' },
    dtaNoOp: { name: 'Describe the Action no-ops recognized', unit: 'count', better: 'higher', note: 'Out of 9 no-op transitions.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('DashWorld') && html.includes('188 real-world dashboards'));
    const f12 = /<figure\b[^>]*\bid="A15\.T12"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f13 = /<figure\b[^>]*\bid="A15\.T13"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f12 && f13, 'DashWorld Tables 12 or 13 missing');
    const t12 = grid(flatPaperTables(f12[1])[0]);
    const t13 = grid(flatPaperTables(f13[1])[0]);
    check(t12.length === 26 && t12[0].length === 3, `DashWorld Table 12 shape ${t12.length}x${t12[0]?.length}`);
    check(t13.length === 26 && t13[0].length === 10, `DashWorld Table 13 shape ${t13.length}x${t13[0]?.length}`);
    check(t12[1].join('|') === 'Model|PtF|PtA');
    check(t13[1][0] === 'Model' && t13[1][1] === 'Sat.' && t13[1][8] === 'Valid');

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < t12.length; i++) {
      const m12 = t12[i][0].trim();
      const m13 = t13[i][0].trim();
      check(m12 === m13, `DashWorld row ${i} mismatch: ${m12} vs ${m13}`);
      if (m12 === 'Hosted/API models' || m12 === 'Local models') continue;
      const open = i > 15;
      const ptf = pair(t12[i][1]);
      const pta = pair(t12[i][2]);
      const sat = pair(t13[i][1]);
      const elem = pair(t13[i][2]);
      const txt = pair(t13[i][3]);
      const contr = pair(t13[i][4]);
      const pres = pair(t13[i][5]);
      const compl = pair(t13[i][6]);
      const dtfNoOp = pair(t13[i][7]);
      const valid = pair(t13[i][8]);
      const dtaNoOp = pair(t13[i][9]);
      for (const [idx, setting] of [[0, 'No reasoning'], [1, 'Reasoning']] as const) {
        if (ptf[idx] === null && pta[idx] === null && sat[idx] === null && valid[idx] === null) continue;
        check(
          ptf[idx] !== null && pta[idx] !== null && sat[idx] !== null && valid[idx] !== null &&
          elem[idx] !== null && txt[idx] !== null && contr[idx] !== null && pres[idx] !== null &&
          compl[idx] !== null && dtfNoOp[idx] !== null && dtaNoOp[idx] !== null,
          `DashWorld partial ${setting} row for ${m12}`,
        );
        const score = Number(((ptf[idx]! + pta[idx]! + sat[idx]! + valid[idx]!) / 4).toFixed(2));
        rows.push({
          model: m12,
          setting,
          ...(open ? { open: true } : {}),
          score,
          metrics: {
            pickFuture: ptf[idx]!,
            pickAction: pta[idx]!,
            describeFuture: sat[idx]!,
            describeAction: valid[idx]!,
            dtfElement: elem[idx]!,
            dtfText: txt[idx]!,
            dtfContradicted: contr[idx]!,
            dtfPreservationContradicted: pres[idx]!,
            dtfCompleteness: compl[idx]!,
            dtfNoOp: dtfNoOp[idx]!,
            dtaNoOp: dtaNoOp[idx]!,
          },
        });
      }
    }
    check(rows.length === 33, `DashWorld expected 33 configurations, got ${rows.length}`);
    return checked(rows, 33);
  },
};

export default board;
