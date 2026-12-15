import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.21830';

// Paper names Qwen3-235B-Instruct (Jul 2025 instruct split); DeepSeek-V3 is undated and stays guarded.
const MODEL_MAP: Record<string, string> = {
  'Llama 3.3-70B': 'Llama-3.3-70B-Instruct',
  'Qwen3-235B-Instruct': 'Qwen3-235B-A22B-Instruct',
};

export default {
  benchmark: 'mat-pref',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Mat-Pref (arXiv:${ARXIV}) HTML Tables 1, 2, 13, and 21, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean logical-question accuracy (%) across IID, OOD-host, and OOD-property splits from Tables 1 and 2, with all three evaluation splits in parts.',
  stats: {
    ...Object.fromEntries(['iid', 'oodHost', 'oodProperty'].map((key, i) => [
      key + 'Question', { name: ['IID', 'OOD-host', 'OOD-property'][i] + ' question accuracy', unit: '%', note: 'Table 21 treats permutations as separate questions.' },
    ])),
    trainingCostApprox: { name: 'Approximate stage compute cost', unit: 'usd', note: 'Table 13 reports training-stage cost for Qwen3-8B.' },
    trainingMinutesApprox: { name: 'Approximate stage training duration', unit: 'minutes', note: 'Table 13 reports duration for each Qwen3-8B training stage.' },
    trainingEpochs: { name: 'Stage training epochs', unit: 'count' },
    trainingSteps: { name: 'Stage training steps', unit: 'count' },
    completionTokenCap: { name: 'Stage completion token limit', unit: 'tokens', note: 'Maximum during training, separate from observed output length.' },
    traceCostApprox: { name: 'Approximate pipeline trace generation cost', unit: 'usd', note: 'Table 13 reports this once for the complete Qwen3-8B pipeline.' },
    pipelineCostApprox: { name: 'Approximate total training pipeline cost', unit: 'usd', note: 'Table 13 gives an approximate total for the complete Qwen3-8B pipeline.' },
  },
  parts: {
    iid: { name: 'IID', group: 'Split' },
    oodHost: { name: 'OOD-Host', group: 'Split' },
    oodProperty: { name: 'OOD-Property', group: 'Split' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Logical-question accuracy/i.test(x.caption),
    );
    if (!t1) throw new Error('mat-pref: Table 1 not found');
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Replication on Llama-3\.1-8B-Instruct/i.test(x.caption),
    );

    const training = tables.find(t => /^Table 13: Training hyperparameters/.test(t.caption));
    const intervals = tables.find(t => /^Table 21: Question-level vs./.test(t.caption));
    if (training?.rows[0]?.join('|') !== 'Parameter|SFT|GRPO' || training.rows[1]?.[1] !== 'Qwen3-8B' ||
        intervals?.rows[0]?.join('|') !== 'Model|Split|Question-level [95% CI]|Logical-level [95% CI]') throw new Error('Mat-Pref auxiliary tables changed');
    const byLabel = new Map(training.rows.map(row => [row[0], row]));
    const cost = (label: string, col: number) => {
      const m = /^∼ \$(\d+(?:\.\d+)?)$/.exec(byLabel.get(label)?.[col] ?? '');
      if (!m) throw new Error('Missing approximate cost for ' + label);
      return Number(m[1]);
    };
    // Table 13 is the Qwen training pipeline. Never assign these costs to Llama or to inference.
    function trainingStats(col: number) {
      const schedule = /^(\d+) epoch \((\d+) steps\)$/.exec(byLabel.get('Epochs / steps')?.[col] ?? '');
      const time = /^∼ ([\d.]+) (min|hr)$/.exec(byLabel.get('Training duration')?.[col] ?? '');
      const cap = byLabel.get('Max completion tokens')?.[col];
      if (!time || !schedule || !cap || !/^\d,\d{3}$/.test(cap)) throw new Error('Invalid training settings');
      return {
        trainingEpochs: Number(schedule[1]), trainingSteps: Number(schedule[2]),
        trainingMinutesApprox: Number(time[1]) * (time[2] === 'hr' ? 60 : 1),
        trainingCostApprox: cost('Compute cost', col), completionTokenCap: Number(cap.replace(',', '')),
        ...(col === 2 ? { traceCostApprox: cost('Trace generation cost', 1), pipelineCostApprox: cost('Total pipeline cost', 1) } : {}),
      };
    }
    const byModel = new Map<string, Record<string, number>>();
    const labels = new Map([['Qwen2.5-72B', 'Qwen2.5-72B'], ['SFT', 'Qwen3-8B + SFT'], ['GRPO', 'Qwen3-8B + SFT + GRPO']]);
    const splits = new Map([['IID', 'iid'], ['OOD-host', 'oodHost'], ['OOD-property', 'oodProperty']]);
    let group = '';
    for (const [model, split, question, logical] of intervals.rows.slice(1)) {
      if (model) group = model;
      const name = labels.get(group), key = splits.get(split);
      if (!name || !key) throw new Error('Unknown Mat-Pref split');
      const out = byModel.get(name) ?? {};
      for (const [stem, cell] of [[key, logical], [key + 'Question', question]]) {
        const m = /= ([\d.]+)% \[([\d.]+), ([\d.]+)\]$/.exec(cell);
        if (!m || !(+m[2] <= +m[1] && +m[1] <= +m[3]) || stem in out) throw new Error('Invalid Wilson interval');
        out[stem] = Number(m[1]);
        out[stem + 'Low'] = Number(m[2]);
        out[stem + 'High'] = Number(m[3]);
      }
      byModel.set(name, out);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Random\b/i.test(raw)) continue;
      const iid = firstNum(r[1]);
      const oodHost = firstNum(r[2]);
      const oodProp = firstNum(r[3]);
      if (iid === undefined || oodHost === undefined || oodProp === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const ci = byModel.get(raw);
      if (ci && (ci.iid !== iid || ci.oodHost !== oodHost || ci.oodProperty !== oodProp)) throw new Error('Mat-Pref split mismatch');
      const stage = raw === 'Qwen3-8B + SFT + GRPO' ? 2 : raw === 'Qwen3-8B + SFT' || raw === 'Qwen3-8B + SFT (SC@8)' ? 1 : 0;
      rows.push({
        model,
        score: round((iid + oodHost + oodProp) / 3, 2),
        metrics: {
          ...ci,
          ...(stage ? trainingStats(stage) : {}),
          iid: round(iid, 2),
          oodHost: round(oodHost, 2),
          oodProperty: round(oodProp, 2),
        },
      });
    }

    // Table 2 adds Llama-3.1-8B-Instruct (Base, SFT, GRPO); keep SFT/GRPO distinct so fine-tunes never credit to base.
    if (t2) {
      const cols: [string, number][] = [
        ['Llama-3.1-8B-Instruct', 2],
        ['Llama-3.1-8B-Instruct + SFT', 3],
        ['Llama-3.1-8B-Instruct + SFT + GRPO', 4],
      ];
      for (const [name, colIdx] of cols) {
        let iid: number | undefined;
        let oodHost: number | undefined;
        let oodProp: number | undefined;
        for (const r of t2.rows.slice(1)) {
          const sp = (r[0] ?? '').trim();
          const v = firstNum(r[colIdx]);
          if (v === undefined) continue;
          if (/^IID$/i.test(sp)) iid = v;
          else if (/^OOD-host$/i.test(sp)) oodHost = v;
          else if (/^OOD-property$/i.test(sp)) oodProp = v;
        }
        if (iid !== undefined && oodHost !== undefined && oodProp !== undefined) {
          rows.push({
            model: name,
            score: round((iid + oodHost + oodProp) / 3, 2),
            metrics: {
              iid: round(iid, 2),
              oodHost: round(oodHost, 2),
              oodProperty: round(oodProp, 2),
            },
          });
        }
      }
    }

    if (rows.length < 10) throw new Error(`mat-pref: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
