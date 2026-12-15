import { tables as htmlTables } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'psi-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25840',
  feed: 'https://arxiv.org/html/2604.25840',
  terms: 'Tables 1, 3, and 8 from the PSI-Bench paper (arXiv:2604.25840, CC BY 4.0).',
  headline: 'Overall average human-alignment score across five depression patient simulator fidelity dimensions under PATIENT-Psi and Roleplay-doh frameworks.',
  harnesses: 'system',
  stats: {
    mtld: { name: 'Mean lexical diversity (MTLD)', unit: 'score', note: 'Table 3 gives the mean and standard deviation of MTLD for each model and framework.' },
    nep: { name: 'Negative Emotional Patterns', unit: '%', better: 'higher' },
    valence: { name: 'Emotional Valence', unit: '%', better: 'higher' },
    diversity: { name: 'Lexical Diversity', unit: '%', better: 'higher' },
    length: { name: 'Response Length Similarity', unit: '%', better: 'higher' },
    markers: { name: 'Depression Markers Alignment', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.25840');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Benchmark results across all dimensions/i.test(t.caption));
    const t8 = tables.find((t) => /Table\s+8\b/i.test(t.caption) && /Models used in our experiments/i.test(t.caption));
    if (!t1) throw new Error('PSI-Bench Table 1 not found');

    const fullNames = new Map<string, string>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const alias = r[1]?.trim() ?? '';
        const full = r[2]?.trim() ?? '';
        if (alias && full) fullNames.set(alias.toLowerCase(), full);
      }
    }

    // In Table 3 the row colors identify frameworks. A blank name continues the previous model.
    const lexical = htmlTables(html).find(t => t[0]?.map(c => c.text).join('|') === 'Setting|Dist|All|Mean|Std');
    if (!lexical || !/Blue rows correspond to PATIENT-/.test(html) || !/orange rows to Roleplay-doh/.test(html))
      throw new Error('PSI-Bench lexical diversity legend missing');
    const mtld = new Map<string, { mtld: number; mtldStd: number }>();
    let current = '';
    for (const r of lexical.slice(1)) {
      if (r[0].text) current = r[0].text;
      if (current === 'human') continue;
      const style = r[4].attrs.style;
      const code = style?.includes('#DCEBFF') ? 'PS' : style?.includes('#FFEBD2') ? 'RD' : undefined;
      if (!current || !code || mtld.has(code + current) || !r.slice(3).every(c => /^\d+\.\d+$/.test(c.text)))
        throw new Error('Unrecognized Table 3 model, framework, or MTLD');
      mtld.set(code + current, { mtld: Number(r[3].text), mtldStd: Number(r[4].text) });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const settingCell = r[1]?.trim() ?? '';
      if (!settingCell || /^Setting$/i.test(settingCell) || isRefRow(settingCell)) continue;
      const m = settingCell.match(/^(PS|RD)-\s*(.+)$/i);
      if (!m) continue;
      const harness = m[1].toUpperCase() === 'PS' ? 'PATIENT-Psi' : 'Roleplay-doh';
      const alias = m[2].trim();
      const nep = firstNum(r[2]);
      const valence = firstNum(r[3]);
      const diversity = firstNum(r[4]);
      const length = firstNum(r[5]);
      const markers = firstNum(r[6]);
      const overall = firstNum(r[7]);
      if (overall === undefined) continue;
      const spread = mtld.get(m[1].toUpperCase() + alias);
      if (!spread) throw new Error('Missing lexical statistics for ' + settingCell);
      const model = fullNames.get(alias.toLowerCase()) ?? alias;
      rows.push({
        model: guardSnapshot(model),
        harness,
        score: overall,
        metrics: {
          ...spread,
          ...(nep !== undefined ? { nep } : {}),
          ...(valence !== undefined ? { valence } : {}),
          ...(diversity !== undefined ? { diversity } : {}),
          ...(length !== undefined ? { length } : {}),
          ...(markers !== undefined ? { markers } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
