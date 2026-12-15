import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'storybench-2025',
  static: 'paper',
  url: 'https://arxiv.org/abs/2506.13356',
  feed: 'https://arxiv.org/html/2506.13356',
  terms: 'Tables 2, 3, and 4 from the StoryBench paper (arXiv:2506.13356, CC BY 4.0).',
  headline: 'Overall multi-turn interactive fiction accuracy (%) under the unaided Improved Self Recovery protocol (Table 4), with Original Self Recovery (Table 3) and Immediate Feedback (Table 2) in stats.',
  stats: {
    improvedRuntime: { name: 'Improved self recovery runtime', unit: 'seconds' },
    improvedRuntimeSpread: { name: 'Improved self recovery runtime spread', unit: 'seconds', note: 'Magnitude after the reported ± sign. The paper does not label an interval level here.' },
    improvedTokens: { name: 'Improved self recovery token consumption', unit: 'tokens' },
    improvedTokensSpread: { name: 'Improved self recovery token spread', unit: 'tokens', note: 'Magnitude after the reported ± sign. The paper does not label an interval level here.' },
    originalRuntime: { name: 'Original self recovery runtime', unit: 'seconds' },
    originalTokens: { name: 'Original self recovery token consumption', unit: 'tokens' },
    immediateRuntime: { name: 'Immediate feedback runtime', unit: 'seconds' },
    immediateRuntimeSpread: { name: 'Immediate feedback runtime spread', unit: 'seconds', note: 'Magnitude after the reported ± sign. The paper does not label an interval level here.' },
    immediateTokens: { name: 'Immediate feedback token consumption', unit: 'tokens' },
    immediateTokensSpread: { name: 'Immediate feedback token spread', unit: 'tokens', note: 'Magnitude after the reported ± sign. The paper does not label an interval level here.' },
    firstTry: { name: 'First-Try Accuracy (Improved Self Recovery)', unit: '%' },
    hard: { name: 'Hard Accuracy (Improved Self Recovery)', unit: '%' },
    easy: { name: 'Easy Accuracy (Improved Self Recovery)', unit: '%' },
    origSelfRecovery: { name: 'Original Self Recovery Overall (Table 3)', unit: '%' },
    immediateFeedback: { name: 'Immediate Feedback Overall (Table 2)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2506.13356');
    const tables = parseLtxTables(html);
    const readOverall = (re: RegExp) => {
      const tbl = tables.find((t) => re.test(t.caption));
      const map = new Map<string, number>();
      if (!tbl || tbl.rows.length < 2) return map;
      const header = tbl.rows[0];
      const overallRow = tbl.rows.find((r) => /overall acc/i.test(r[0] ?? ''));
      if (!overallRow) return map;
      for (let i = 1; i < header.length; i++) {
        const name = header[i]?.trim() ?? '';
        const sc = firstNum(overallRow[i]);
        if (name && sc !== undefined) map.set(name.toLowerCase(), sc);
      }
      return map;
    };
    const immMap = readOverall(/Table\s+2\b.*Immediate Feedback/i);
    const origMap = readOverall(/Table\s+3\b.*Original Self Recovery/i);

    const t4 = tables.find((t) => /Table\s+4\b.*Improved Self Recovery/i.test(t.caption));
    if (!t4 || t4.rows.length < 2) throw new Error('StoryBench Table 4 not found');
    const header = t4.rows[0];
    const overallRow = t4.rows.find((r) => /overall acc/i.test(r[0] ?? ''));
    const firstRow = t4.rows.find((r) => /first-try acc/i.test(r[0] ?? ''));
    const hardRow = t4.rows.find((r) => /hard acc/i.test(r[0] ?? ''));
    const easyRow = t4.rows.find((r) => /easy acc/i.test(r[0] ?? ''));
    if (!overallRow) throw new Error('StoryBench Table 4 overall row not found');

    // The paper prints both the center and its optional spread in thousands.
    const resources = new Map<string, Record<string, number>>();
    for (const [prefix, re] of [
      ['improved', /^Table 4\b.*Improved Self Recovery/i],
      ['original', /^Table 3\b.*Original Self Recovery/i],
      ['immediate', /^Table 2\b.*Immediate Feedback/i],
    ] as const) {
      const table = tables.find((t) => re.test(t.caption));
      if (!table) continue;
      for (const [label, measure] of [['Runtime Cost (s)', 'Runtime'], ['Token Cons', 'Tokens']]) {
        const row = table.rows.find((r) => r[0] === label);
        if (!row) continue;
        for (let c = 1; c < table.rows[0].length; c++) {
          const model = table.rows[0][c]?.trim();
          const match = row[c]?.match(/^(\d+(?:\.\d+)?)k(?:\s*±\s*(\d+(?:\.\d+)?)k)?$/);
          if (!model || !match) continue;
          const values = resources.get(model) ?? {};
          values[prefix + measure] = Number(match[1]) * 1000;
          if (match[2] !== undefined) values[prefix + measure + 'Spread'] = Number(match[2]) * 1000;
          resources.set(model, values);
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < header.length; i++) {
      const name = header[i]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const sc = firstNum(overallRow[i]);
      if (sc === undefined) continue;
      const orig = origMap.get(name.toLowerCase());
      const imm = immMap.get(name.toLowerCase());
      rows.push({
        model: guardSnapshot(name),
        score: sc,
        metrics: {
          ...resources.get(name),
          ...(firstNum(firstRow?.[i]) !== undefined ? { firstTry: firstNum(firstRow?.[i])! } : {}),
          ...(firstNum(hardRow?.[i]) !== undefined ? { hard: firstNum(hardRow?.[i])! } : {}),
          ...(firstNum(easyRow?.[i]) !== undefined ? { easy: firstNum(easyRow?.[i])! } : {}),
          ...(orig !== undefined ? { origSelfRecovery: orig } : {}),
          ...(imm !== undefined ? { immediateFeedback: imm } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
