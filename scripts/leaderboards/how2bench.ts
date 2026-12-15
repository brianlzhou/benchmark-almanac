import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.08808';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Qwen3-8B-Instruct': 'qwen3-8b',
  'OLMo-3.1-32B-Instruct': 'olmo-3-1-32b-instruct',
  'Qwen3-32B-Instruct': 'qwen3-32b',
  'Claude-Opus-4.5': 'claude-opus-4-5',
  'GPT 5': 'gpt-5',
  'OLMo-2-0425-1B-Instruct': 'olmo-2-1b-instruct',
  'OLMo-2-1124-7B-Instruct': 'olmo-2-1124-7b-instruct',
  'OLMo-2-0325-32B-Instruct': 'olmo-2-32b-instruct',
  'Qwen3-4B-Base': 'qwen3-4b-base',
  'Qwen3-8B-Base': 'qwen3-8b-base',
};

export default {
  benchmark: 'how2bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from How2Bench (arXiv:2602.08808, Tables 8, 9, 10, 11, and 15), licensed under CC BY 4.0.',
  aliases: KNOWN,
  stats: {
    avgGenTokens: { name: 'Average generated tokens', unit: 'tokens', note: 'Table 8 final instruction checkpoints or Table 11 before fine-tuning. Means retain fractional tokens.' },
    formatTask: { name: 'Formatting study task score', unit: '%', note: 'Table 9 reports distinct scores alongside the formatting diagnostics.' },
    stepCountMismatch: { name: 'Step count mismatch', unit: '%', better: 'lower', note: 'Table 9 final checkpoint outputs with a different step count from the reference.' },
    duplicateSteps: { name: 'Examples with duplicate steps', unit: '%', better: 'lower', note: 'Table 9 final checkpoint outputs with a repeated step.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const tbl10 = tables.find(
      (t) =>
        /Table 10\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Claude-Opus-4\.5/i.test(r[0] ?? '')),
    );
    const tbl8 = tables.find(
      (t) =>
        /Table 8\s*:/i.test(t.caption) &&
        t.rows.some((r) => /OLMo-2-0325/i.test(r[0] ?? '')),
    );
    const tbl11 = tables.find(
      (t) =>
        /Table 11\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Qwen3-4B/i.test(r[0] ?? '')),
    );
    const tbl15 = tables.find(
      (t) =>
        /Table 15\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Qwen3-8B \(with thinking\)/i.test(r[0] ?? '')),
    );
    if (!tbl10) throw new Error('how2bench: Table 10 not found');

    const format = tables.find(t => /^Table 9\s*: Formatting proxy metrics/.test(t.caption));
    if (!tbl8 || !tbl11 || tbl8.rows[0][5] !== 'Avg gen tokens' || tbl11.rows[0][5] !== 'Gen tokens (before)' ||
        format?.rows[0]?.slice(4, 7).join('|') !== 'Task score|Step-count mismatch|Dup-step ex.') throw new Error('How2Bench diagnostic tables changed');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();

    // Table 10: main 7 flagship instruct models
    for (const r of tbl10.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const isQwen3 = /^Qwen3-/i.test(raw);
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      const setting = isQwen3 ? 'non-thinking' : undefined;
      const key = `${model}|${setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ model, score, ...(setting ? { setting } : {}) });
    }

    // Table 8: final Posttrain (Instruct) OLMo-2 checkpoints
    if (tbl8) {
      for (const r of tbl8.rows) {
        const suite = (r[0] ?? '').trim();
        const size = (r[1] ?? '').trim();
        const stage = (r[2] ?? '').trim();
        if (!/^OLMo-2-/i.test(suite) || stage !== 'Posttrain') continue;
        const score = firstNum(r[4]);
        if (score === undefined) continue;
        const model = `${suite}-${size}-Instruct`;
        const key = `${model}|`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ model, score });
      }
    }

    // Table 11: Qwen3-4B Base/Instruct and Qwen3-8B Base (Before SFT only)
    if (tbl11) {
      for (const r of tbl11.rows) {
        const baseName = (r[0] ?? '').trim();
        const stage = (r[1] ?? '').trim();
        if (!/^Qwen3-(?:4B|8B)$/i.test(baseName)) continue;
        if (stage !== 'Base' && stage !== 'Instruct') continue;
        const score = firstNum(r[2]);
        if (score === undefined) continue;
        const isAmbigQwen3_4B = baseName === 'Qwen3-4B' && stage === 'Instruct';
        const model = isAmbigQwen3_4B
          ? 'Qwen3-4B-Instruct (version unspecified)'
          : `${baseName}-${stage}`;
        const setting = !isAmbigQwen3_4B && stage === 'Instruct' ? 'non-thinking' : undefined;
        const key = `${model}|${setting ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ model, score, ...(setting ? { setting } : {}) });
      }
    }

    // Table 15: Qwen3-8B with thinking (untrained baseline row only)
    if (tbl15) {
      for (const r of tbl15.rows) {
        const raw = (r[0] ?? '').trim();
        if (!/^Qwen3-8B \(with thinking\)$/i.test(raw)) continue;
        const score = firstNum(r[1]);
        if (score === undefined) continue;
        const model = 'Qwen3-8B-Instruct';
        const setting = 'thinking';
        const key = `${model}|${setting}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ model, score, setting });
      }
    }

    // Table 9 group labels link the dated suites in Table 8 to these final Instruct checkpoints.
    // Its task scores differ from the headline, so preserve that column beside the formatting rates.
    const byModel = new Map(rows.filter(r => r.setting !== 'thinking').map(r => [r.model, r]));
    const suiteByModel = new Map([
      ['OLMo-3-7B-Instruct', 'OLMo-3-1025'],
      ['OLMo-3.1-32B-Instruct', 'OLMo-3-1125'],
    ]);
    for (const [suite, size, stage, step, value, tokens] of tbl8.rows) {
      if (stage !== 'Posttrain' || step !== '-') continue;
      const id = suite === 'OLMo-3-1025' ? 'OLMo-3-7B-Instruct'
        : suite === 'OLMo-3-1125' ? 'OLMo-3.1-32B-Instruct' : suite + '-' + size + '-Instruct';
      const row = byModel.get(id);
      if (!row || row.score !== Number(value) || !/^\d+\.\d+$/.test(tokens)) throw new Error('How2Bench checkpoint mismatch');
      row.metrics = { avgGenTokens: Number(tokens) };
    }
    let group = '';
    for (const [suite, size, stage, step, value, mismatch, dup] of format.rows) {
      if (suite && !size) group = suite;
      if (stage !== 'Posttrain' || step !== '-') continue;
      const id = suite + '-' + size + '-Instruct';
      const row = byModel.get(id);
      if (!row?.metrics || group !== (suiteByModel.get(id) ?? suite) ||
          ![value, mismatch, dup].every(v => /^\d+\.\d+%$/.test(v))) throw new Error('Unmatched formatting checkpoint');
      Object.assign(row.metrics, { formatTask: parseFloat(value), stepCountMismatch: parseFloat(mismatch), duplicateSteps: parseFloat(dup) });
    }
    for (const [suite, stage, before, , , tokens] of tbl11.rows) {
      if (!['Qwen3-4B', 'Qwen3-8B'].includes(suite)) continue;
      const id = suite === 'Qwen3-4B' && stage === 'Instruct' ? 'Qwen3-4B-Instruct (version unspecified)' : suite + '-' + stage;
      const row = byModel.get(id);
      if (!row || row.score !== Number(before) || !/^\d+\.\d+$/.test(tokens)) throw new Error('Unmatched before-SFT row');
      row.metrics = { avgGenTokens: Number(tokens) };
    }
    if (rows.length < 10) throw new Error(`how2bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
