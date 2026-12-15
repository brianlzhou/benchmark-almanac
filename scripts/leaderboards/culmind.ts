import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'culmind',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.21618',
  feed: 'https://arxiv.org/html/2606.21618',
  terms: 'Tables 1, 2 and 7 from the CulMind paper (arXiv:2606.21618, CC BY 4.0).',
  headline: 'Overall macro-averaged score across all seven Chinese cultural heritage subdomains under the answer-only setting.',
  parts: {
    ancientBooks: { name: 'Ancient books', group: 'Subdomain' },
    calligraphy: { name: 'Calligraphy', group: 'Subdomain' },
    painting: { name: 'Painting', group: 'Subdomain' },
    seals: { name: 'Seals', group: 'Subdomain' },
    decorativeArts: { name: 'Decorative arts', group: 'Subdomain' },
    caveMurals: { name: 'Cave murals', group: 'Subdomain' },
    ancientScripts: { name: 'Ancient scripts', group: 'Subdomain' },
  },
  stats: {
    reportedMoeParams: {
      name: 'Reported MoE parameters', unit: 'billions',
      note: 'Table 7 labels these sizes as MoE without specifying whether they count active or total parameters.',
    },
    culmindRDirect: { name: 'CulMind-R direct answer', unit: '%', better: 'higher' },
    culmindRReasoning: { name: 'CulMind-R reasoning answer', unit: '%', better: 'higher' },
    reaScore: { name: 'CulMind-R ReaScore', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.21618');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /CulMind/i.test(t.caption));
    if (!t1) throw new Error('CulMind Table 1 not found');
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /CulMind-R/i.test(t.caption));
    const rMap = new Map<string, { direct?: number; reasoning?: number; rea?: number }>();
    if (t2) {
      for (const r of t2.rows) {
        const m = r[0]?.trim() ?? '';
        const d = firstNum(r[1]);
        const rs = firstNum(r[2]);
        const rea = firstNum(r[3]);
        if (m && !isRefRow(m) && d !== undefined) {
          rMap.set(m, {
            direct: round(d * 100, 1),
            ...(rs !== undefined ? { reasoning: round(rs * 100, 1) } : {}),
            ...(rea !== undefined ? { rea: round(rea * 100, 1) } : {}),
          });
        }
      }
    }
    const detail = tables.find((t) => /^Table 7\b/.test(t.caption) && t.rows[0][1] === 'Open-Source');
    if (!detail || detail.rows[0][2] !== 'Parameters') throw new Error('CulMind Table 7 changed');
    const evaluated = detail.rows.slice(1).filter((r) => r[6] === 'Evaluated');
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[8]);
      if (overall === undefined) continue;
      const p = (i: number) => {
        const v = firstNum(r[i]);
        return v !== undefined ? round(v * 100, 1) : undefined;
      };
      const rm = rMap.get(raw);
      const metrics: Record<string, number> = {};
      const entries: [string, number | undefined][] = [
        ['ancientBooks', p(1)],
        ['calligraphy', p(2)],
        ['painting', p(3)],
        ['seals', p(4)],
        ['decorativeArts', p(5)],
        ['caveMurals', p(6)],
        ['ancientScripts', p(7)],
        ['culmindRDirect', rm?.direct],
        ['culmindRReasoning', rm?.reasoning],
        ['reaScore', rm?.rea],
      ];
      for (const [k, v] of entries) if (v !== undefined) metrics[k] = v;
      const modelRows = evaluated.filter(([name]) => name === raw);
      if (modelRows.length !== 1) throw new Error('CulMind: check evaluated model ' + raw);
      const [, flag, size] = modelRows[0];
      if (!['Yes', 'No'].includes(flag)) throw new Error('CulMind: unexpected openness flag');
      const match = size.match(/^(\d+(?:\.\d+)?)B( \(MoE\))?$/);
      if (!match && size !== '-') throw new Error('CulMind: unexpected parameter size');
      if (match?.[2]) metrics.reportedMoeParams = Number(match[1]);
      rows.push({
        model: guardSnapshot(raw.replace(/^(InternVL3\.5-[\w.-]+)-Instruct$/i, '$1')),
        open: flag === 'Yes',
        ...(match && !match[2] ? { params: Number(match[1]) } : {}),
        score: round(overall * 100, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
