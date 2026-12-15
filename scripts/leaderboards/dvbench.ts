import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'dvbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.29711',
  feed: 'https://arxiv.org/html/2608.29711',
  terms: 'Tables 2 and 8 from the DVBench paper (arXiv:2608.29711, CC BY 4.0).',
  headline: 'Average closed-ended accuracy across Narrative, Animation, Chart Perception, and Reasoning questions on 300 data videos.',
  parts: {
    narrative: 'Narrative',
    animation: 'Animation',
    perception: 'Chart Perception',
    reasoning: 'Reasoning',
  },
  stats: {
    emsRef: { name: 'Alignment EMScore ref', unit: 'score', better: 'higher' },
    bleu2: { name: 'Alignment BLEU-2', unit: 'score', better: 'higher' },
    meteor: { name: 'Alignment METEOR', unit: 'score', better: 'higher' },
    bertF1: { name: 'Alignment BERTScore F1', unit: '%', better: 'higher' },
    ems: { name: 'Alignment EMS', unit: 'score', better: 'higher' },
    humanEval: { name: 'Alignment Human Eval', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.29711');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Performance of evaluated MLLMs on DVBench/i.test(t.caption));
    if (!tbl) throw new Error('DVBench Table 2 not found');
    const licenses = tables.find((t) => /^Table 8: Summary of licenses/.test(t.caption));
    if (licenses?.rows[0][1] !== 'Model License / Access') throw new Error('DVBench Table 8 changed');
    const modelLicenses = new Map<string, string>();
    let local = false;
    for (const [model, label] of licenses.rows.slice(1)) {
      if (model === 'Locally Deployed Open-Source Models') { local = true; continue; }
      if (model === 'Official API Models') { local = false; continue; }
      // API access terms do not name a model license. Kimi is in the API group but
      // explicitly listed as open-source in the results table.
      if (local && label === 'Apache 2.0') modelLicenses.set(model, label);
    }
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source Models') { open = true; continue; }
      if (groupLabel === 'Proprietary Models') { open = false; continue; }
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^(?:Proprietary|Open-source)/i.test(name) || isRefRow(name)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      const narrative = firstNum(r[2]);
      const animation = firstNum(r[3]);
      const perception = firstNum(r[4]);
      const reasoning = firstNum(r[5]);
      const bleu2 = firstNum(r[6]);
      const meteor = firstNum(r[7]);
      const bertF1 = firstNum(r[8]);
      const ems = firstNum(r[9]);
      const emsRef = firstNum(r[10]);
      const humanEval = firstNum(r[11]);
      rows.push({
        model: guardSnapshot(name),
        ...(modelLicenses.has(name) ? { license: modelLicenses.get(name) } : {}),
        score: avg,
        ...(open !== undefined ? { open } : {}),
        metrics: {
          ...(narrative !== undefined ? { narrative } : {}),
          ...(animation !== undefined ? { animation } : {}),
          ...(perception !== undefined ? { perception } : {}),
          ...(reasoning !== undefined ? { reasoning } : {}),
          ...(bleu2 !== undefined ? { bleu2 } : {}),
          ...(meteor !== undefined ? { meteor } : {}),
          ...(bertF1 !== undefined ? { bertF1 } : {}),
          ...(ems !== undefined ? { ems } : {}),
          ...(emsRef !== undefined ? { emsRef } : {}),
          ...(humanEval !== undefined ? { humanEval } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
