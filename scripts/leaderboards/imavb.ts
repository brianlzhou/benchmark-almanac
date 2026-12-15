import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxSpanTables,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.13737';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'imavb',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from IMAVB (arXiv:2605.13737, Tables 1, 3, 6, 12 and 18), licensed under CC BY-SA 4.0.',
  parts: {
    standard_v: { name: 'Standard Visual (Fixed Order)', group: 'Fixed Order', unit: '%', better: 'higher' },
    standard_a: { name: 'Standard Audio (Fixed Order)', group: 'Fixed Order', unit: '%', better: 'higher' },
    mis_v: { name: 'Misleading Visual (Fixed Order)', group: 'Fixed Order', unit: '%', better: 'higher' },
    mis_a: { name: 'Misleading Audio (Fixed Order)', group: 'Fixed Order', unit: '%', better: 'higher' },
    shuffledVisual: { name: 'Standard visual (shuffled)', group: 'Shuffled', unit: '%', better: 'higher', note: 'Table 1 reports a mean over three shuffles with a 95% confidence half-width in points.' },
    shuffledAudio: { name: 'Standard audio (shuffled)', group: 'Shuffled', unit: '%', better: 'higher', note: 'Table 1 reports a mean over three shuffles with a 95% confidence half-width in points.' },
    shuffled_bal: { name: 'Shuffled Option Order Balanced Acc', group: 'Shuffled', unit: '%', better: 'higher' },
  },
  stats: {
    lensVisual: { name: 'Standard visual peak logit-lens probability', unit: 'score', note: 'Table 3 gives the peak probability of the correct answer on the 0 to 1 scale.' },
    lensAudio: { name: 'Standard audio peak logit-lens probability', unit: 'score', note: 'Table 3 gives the peak probability of the correct answer on the 0 to 1 scale.' },
    pglaVisual: { name: 'Standard visual accuracy after PGLA', unit: '%', better: 'higher', note: 'Table 12 reports the best intervention per model on the 75% split.' },
    pglaAudio: { name: 'Standard audio accuracy after PGLA', unit: '%', better: 'higher', note: 'Table 12 reports the best intervention per model on the 75% split.' },
    twinsRunnerUp: {
      name: 'Reject option ranked second on standard twins', unit: '%',
      note: 'Table 18 reports this fixed-order diagnostic for models with option logits.',
    },
    shuffledTokenLimit: { name: 'Shuffled baseline output cap', unit: 'tokens', note: 'Table 6 specifies the maximum new tokens for A1, the three-shuffle baseline.' },
  },
  headline:
    'Fixed-order balanced accuracy (%) across the 2x2 standard and misleading vision/audio conditions from Table 1 of IMAVB (arXiv:2605.13737), with per-condition and shuffled-order balanced accuracies in parts. Higher is better. Size-unspecified Qwen2.5-Omni and Qwen3-Omni rows remain unlinked.',
  aliases: {
    'MiniCPM-o 2.6': 'minicpm-o-2-6',
    'Baichuan-Omni-1.5': 'baichuan-omni-1-5',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxSpanTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:\s*Baseline accuracy/i.test(t.caption) &&
        t.rows.some((r) => /Gemini 3\.1 Pro/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('imavb: Table 1 not found');

    const appendix = parseLtxTables(html);
    const lens = tables.find((x) => /^Table 3\b/.test(x.caption) && x.rows[1].slice(7, 9).join('|') === 'std_v|std_a');
    const intervention = tables.find((x) => /^Table 12\b/.test(x.caption) && x.rows[0].slice(1, 3).join('|') === 'std_v|std_a');
    if (!lens || !intervention || tbl.rows[1].slice(6, 8).join('|') !== 'std_v|std_a')
      throw new Error('imavb: missing standard conditions');
    const ranks = appendix.find((x) => /^Table 18\b/.test(x.caption) && x.rows[0][4] === 'Runner-up on std. twins');
    const prompts = appendix.find((x) => /^Table 6\b/.test(x.caption) && x.rows[0][3] === 'Tokens');
    const cap = prompts?.rows.find(([id, name]) => id === 'A1' && name === 'Baseline')?.[3];
    if (!ranks || !cap || !/^\d+$/.test(cap)) throw new Error('imavb: appendix tables changed');
    const twins = new Map<string, number>();
    for (const r of ranks.rows.slice(1)) {
      if (twins.has(r[0]) || !/^\d+(?:\.\d+)?$/.test(r[4])) throw new Error('imavb: invalid Table 18 row');
      twins.set(r[0], Number(r[4]));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').replace(/[‡†*]+/g, '').trim();
      if (!raw || /^(Model|Fixed|Shuffled)$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 10) continue;
      const [stdV, stdA, misV, misA, bal, , , , , shufBal] = nums;
      const model =
        raw === 'Qwen2.5-Omni' || raw === 'Qwen3-Omni'
          ? `${raw} (variant unspecified)`
          : raw;
      const diagnostic: Record<string, number> = {};
      const peak = lens.rows.slice(2).filter(([label]) => label === raw);
      const pgla = intervention.rows.slice(1).filter(([label]) => label === raw);
      for (const [j, label] of ['Visual', 'Audio'].entries()) {
        const shuffled = r[j + 6].match(/^(\d+\.\d+)\s*±\s*(\d+\.\d+)$/);
        if (!shuffled) throw new Error('imavb: missing shuffled accuracy for ' + raw);
        diagnostic['shuffled' + label] = Number(shuffled[1]);
        // Preserve the published half-width without constructing endpoints.
        diagnostic['shuffled' + label + 'Ci95'] = Number(shuffled[2]);
        if (raw === 'Gemini 3.1 Pro') continue; // No representation or intervention results.
        if (peak.length !== 1 || pgla.length !== 1 || !/^\.\d+$/.test(peak[0][j + 7]) ||
            !/^\d+\.\d+$/.test(pgla[0][j + 1])) throw new Error('imavb: inconsistent diagnostic ' + raw);
        diagnostic['lens' + label] = Number(peak[0][j + 7]);
        diagnostic['pgla' + label] = Number(pgla[0][j + 1]);
      }
      rows.push({
        model,
        score: bal,
        metrics: {
          ...diagnostic,
          shuffledTokenLimit: Number(cap),
          ...(twins.has(raw) ? { twinsRunnerUp: twins.get(raw)! } : {}),
          standard_v: stdV,
          standard_a: stdA,
          mis_v: misV,
          mis_a: misA,
          shuffled_bal: shufBal,
        },
      });
    }
    if (rows.length !== 9) throw new Error(`imavb: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
