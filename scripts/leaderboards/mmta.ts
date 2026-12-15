import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL-30B-A3B-Inst.': 'Qwen3-VL-30B-A3B-Instruct',
  'Qwen3-Omni-30B-A3B-Inst.': 'Qwen3-Omni-30B-A3B-Instruct',
  'Gemini-3-flash': 'Gemini 3 Flash',
};

const categories = ['AgiBot', 'CoVLA', 'CUHK-X', 'FuFa', 'HoloA', 'MIMIC-death', 'MIMIC-disch', 'PixelRec', 'SP500', 'Terra'];
const labelKey = (name: string) => name.replace(/-/g, '');
const diagnostics: Leaderboard['stats'] = {};
for (const [i, name] of categories.entries()) {
  const key = labelKey(name);
  diagnostics['parsed' + key] = { name: name + (i < 7 ? ' parsed Macro-F1' : ' parsed MAPE'), unit: i < 7 ? 'score' : '%',
    note: 'Base metric on parsed samples only (Tables 9–10).' };
  diagnostics['success' + key] = { name: name + ' success rate', unit: '%', note: 'Share of samples with a parseable output (Tables 9–10).' };
  diagnostics['oom' + key] = { name: name + ' out of memory', unit: '%', note: 'Share of all samples (Table 11).' };
  diagnostics['otherFailure' + key] = { name: name + ' other inference failures', unit: '%', note: 'Share of all samples (Table 11).' };
  diagnostics['unparsable' + key] = { name: name + ' unparsable outputs', unit: '%', note: 'Share of all samples (Table 11).' };
}
const contrasts = ['CoVLA', 'HoloA', 'CUHK-X', 'MIMIC', 'AgiBot', 'FuFa', 'PixelRec', 'SP500', 'Terra'];
for (const [i, name] of contrasts.entries()) {
  diagnostics['delta' + labelKey(name)] = { name: name + (i < 6 ? ' swF1 difference' : ' swMAPE difference'),
    unit: i < 6 ? 'score' : '%', note: 'TimeOmni-v minus the strongest baseline on this dataset (Table 12), in the source units.' };
}

const board: Leaderboard = {
  benchmark: 'mmta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.17856',
  feed: 'https://arxiv.org/html/2610.17856',
  terms: 'Tables 1, 2 and 9–12 from the MMTA paper (arXiv:2610.17856, CC BY 4.0).',
  headline: 'Overall average sample-weighted F1 (scaled to percentage) across six multimodal time-series classification tasks.',
  stats: {
    ...diagnostics,
    agiBotTsTokens: { name: 'AgiBot median time-series input', unit: 'tokens', note: 'Table 2 counts only the time-series input. Qwen2.5-Omni-7B uses the text representation in this AgiBot comparison.' },
    agiBotTime: { name: 'AgiBot time per sample', unit: 'seconds', note: 'Single-H200 efficiency study (Table 2).' },
    agiBotPeakVram: { name: 'AgiBot peak VRAM', unit: 'gb', note: 'Single-H200 efficiency study (Table 2).' },
    agiBotCompleted: { name: 'AgiBot completed samples', unit: 'count', note: 'Samples completed out of 131 in the efficiency study (Table 2).' },
    agiBotTsTokenRatio: { name: 'AgiBot token compression', unit: 'speedup', note: 'Qwen2.5-Omni-7B text baseline divided by TimeOmni-v (Table 2).' },
    agiBotTimeRatio: { name: 'AgiBot time ratio', unit: 'speedup', note: 'Text baseline divided by TimeOmni-v (Table 2).' },
    agiBotVramRatio: { name: 'AgiBot VRAM ratio', unit: 'speedup', note: 'Text baseline divided by TimeOmni-v (Table 2).' },
    avgMape: { name: 'Forecasting Avg swMAPE', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.17856');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Main results on MMTA/i.test(t.caption));
    if (!tbl) throw new Error('MMTA Table 1 not found');
    const efficiency = tables.find((t) => /^Table 2: Inference cost/.test(t.caption) && t.rows[0]?.[1].startsWith('TS tokens'));
    const classification = tables.find((t) => /^Table 9: Classification: base Macro-F1/.test(t.caption));
    const forecasting = tables.find((t) => /^Table 10: Forecasting: base MAPE/.test(t.caption));
    const failures = tables.find((t) => /^Table 11: Failure taxonomy/.test(t.caption));
    const paired = tables.find((t) => /^Table 12: Paired bootstrap comparison of TimeOmni-v/.test(t.caption));
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (raw === 'Open-source vision-language MLLMs' || raw === 'Open-source omni-modal MLLMs') open = true;
      if (raw === 'Proprietary models') open = false;
      if (raw === 'TimeOmni-v (Ours)') open = undefined; // Separate proposed model (§5.1).
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const f1 = firstNum(r[10]);
      const mape = firstNum(r[11]);
      if (f1 === undefined) continue;
      const cleaned = raw.replace(/\s*\(Ours\)\s*$/i, '').trim();
      const extra: Record<string, number> = {};
      // The efficiency study covers only AgiBot. Keep its TS-as-text designation separate
      // from the main benchmark's parsing statistics and from average output tokens.
      const costLabel = cleaned === 'Qwen2.5-Omni-7B' ? 'Qwen2.5-Omni-7B (TS-as-text)' : cleaned;
      const usage = efficiency?.rows.find((v) => v[0] === costLabel);
      if (usage && /^\d+ \/ 131$/.test(usage[4])) {
        extra.agiBotTsTokens = Number(usage[1].replace(/,/g, ''));
        extra.agiBotTime = Number(usage[2]);
        extra.agiBotPeakVram = Number(usage[3]);
        extra.agiBotCompleted = Number(usage[4].split(' ')[0]);
      }
      if (cleaned === 'TimeOmni-v') {
        const ratios = efficiency?.rows.find((v) => v[0] === 'Ratio (baseline / TimeOmni-v)');
        if (ratios) {
          ['agiBotTsTokenRatio', 'agiBotTimeRatio', 'agiBotVramRatio'].forEach((key, i) => {
            const value = firstNum(ratios[i + 1]);
            if (value !== undefined) extra[key] = value;
          });
        }
        if (paired && paired.rows[3]?.[0] === 'Δ' && paired.rows[4]?.[0] === '95% CI') {
          contrasts.forEach((dataset, i) => {
            const col = paired.rows[0].indexOf(dataset);
            const delta = paired.rows[3][col]?.replace(/\s/g, '');
            const ci = paired.rows[4][col]?.replace(/\s/g, '').match(/^\[([+-]?\d+\.\d+),([+-]?\d+\.\d+)\]$/);
            if (col !== i + 1 || !ci || !/^[+-]?\d+\.\d+$/.test(delta) || Number(ci[1]) > Number(ci[2])) {
              throw new Error('MMTA: unexpected paired interval for ' + dataset);
            }
            const key = 'delta' + labelKey(dataset);
            extra[key] = Number(delta);
            extra[key + 'Low'] = Number(ci[1]);
            extra[key + 'High'] = Number(ci[2]);
          });
        }
      }
      for (const [i, dataset] of categories.entries()) {
        const key = labelKey(dataset);
        const table = i < 7 ? classification : forecasting;
        const col = table?.rows[0]?.findIndex((s) => s.startsWith(dataset + ' ('));
        const result = table?.rows.find((v) => v[0] === cleaned);
        if (result && col !== undefined && col > 0) {
          const pair = result[col]?.match(/^(-|\d+(?:\.\d+)?) \((\d+(?:\.\d+)?)\)$/);
          if (!pair) throw new Error('MMTA: unexpected parsed result for ' + dataset);
          if (pair[1] !== '-') extra['parsed' + key] = Number(pair[1]);
          extra['success' + key] = Number(pair[2]);
        }
        const codes = failures?.rows.find((v) => v[0] === cleaned);
        if (codes && failures?.rows[0]?.[i + 1] === dataset) {
          const percentages = codes[i + 1].split('/');
          if (percentages.length !== 3 || percentages.some((v) => !/^\d+(?:\.\d+)?$/.test(v))) throw new Error('MMTA: failure taxonomy changed');
          ['oom', 'otherFailure', 'unparsable'].forEach((prefix, j) => { extra[prefix + key] = Number(percentages[j]); });
        }
      }
      rows.push({
        model: MODEL_MAP[cleaned] ?? guardSnapshot(cleaned),
        score: round(f1 * 100, 1),
        ...(open !== undefined ? { open } : {}),
        metrics: {
          ...extra,
          ...(mape !== undefined ? { avgMape: mape } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
