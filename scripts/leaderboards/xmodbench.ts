import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.15148';

// Section 4.1 does not specify parameter size for Qwen2.5-Omni (3B vs 7B) or snapshot dates for Gemini models.
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-Omni': 'Qwen2.5-Omni (size unspecified)',
  'Baichuan Omni 1.5': 'Baichuan-Omni-1.5',
  'VideoLLaMA 2': 'Video-LLaMA 2',
};

const PART_KEYS = [
  'perc',
  'spat',
  'temp',
  'ling',
  'knwl',
  'aToT',
  'aToV',
  'tToA',
  'tToV',
  'vToA',
  'vToT',
] as const;

const usageColumns = [
  ['Perc.', 'Perception'], ['Spat.', 'Spatial'], ['Temp.', 'Temporal'],
  ['Ling.', 'Linguistic'], ['Knwl.', 'External knowledge'], ['Total', 'Full benchmark'],
] as const;
const usageMeasures = [
  ['runTokens', 'token usage', 'tokens', 'Reported token volume for the full 60k evaluation. No split by input or output.'],
  ['runHours', 'runtime', 'hours', 'Reported elapsed evaluation time on eight A6000 GPUs, one process per GPU.'],
] as const;
const usageKey = (index: number, metric: string) => metric + (index === 5 ? 'Total' : usageColumns[index][0].slice(0, -1));

export default {
  benchmark: 'xmodbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from XModBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 11.`,
  headline:
    'Overall average accuracy (%) across all six audio, vision, and text cross-modal configurations in Table 2 (restricted to full tri-modal omni-models, excluding vision-only models and No Context control), with five task families and six modality configurations in parts and cross-modal standard deviation in stats.',
  aliases: {
    'Video-LLaMA 2': 'video-llama-2',
    'Baichuan-Omni-1.5': 'baichuan-omni-1-5',
  },
  parts: {
    perc: { name: 'Perception', group: 'Task Family' },
    spat: { name: 'Spatial', group: 'Task Family' },
    temp: { name: 'Temporal', group: 'Task Family' },
    ling: { name: 'Linguistic', group: 'Task Family' },
    knwl: { name: 'External Knowledge', group: 'Task Family' },
    aToT: { name: 'Audio to Text', group: 'Modality Configuration' },
    aToV: { name: 'Audio to Vision', group: 'Modality Configuration' },
    tToA: { name: 'Text to Audio', group: 'Modality Configuration' },
    tToV: { name: 'Text to Vision', group: 'Modality Configuration' },
    vToA: { name: 'Vision to Audio', group: 'Modality Configuration' },
    vToT: { name: 'Vision to Text', group: 'Modality Configuration' },
  },
  stats: {
    ...Object.fromEntries(usageMeasures.flatMap(([metric, label, unit, note]) =>
      usageColumns.map(([, task], index) => [usageKey(index, metric), {
        name: task + ' ' + label, unit, note: 'Table 11 estimate. ' + note,
      }]))),
    modalityDispersion: {
      name: 'Cross-Modal Accuracy Std',
      unit: '%',
      better: 'lower',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (x) => /Table\s*2\b/i.test(x.caption) && /Results on XModBench/i.test(x.caption),
    );
    if (!t) throw new Error('xmodbench: Table 2 not found');

    // Table 11 supplies estimates for entire task families and the complete run.
    // Preserve the published totals independently, including Qwen's 12.7 hours.
    const estimates = tables.find((x) => /^Table 11: Evaluation cost estimation/.test(x.caption));
    if (!estimates || estimates.rows[0].slice(1).join('|') !== usageColumns.map(([key]) => key).join('|'))
      throw new Error('xmodbench: Table 11 headers changed');
    const usage = new Map<string, Record<string, number>>();
    for (const [label, ...values] of estimates.rows.slice(1)) {
      const pair = label.match(/^(Gemini 2\.5 Pro|Qwen2\.5-Omni)\s+\(\s*(Token usage|Hours)\s*\)$/);
      if (!pair || usage.has(pair[1]) || values.length !== usageColumns.length)
        throw new Error('xmodbench: Table 11 model or columns changed');
      const tokens = pair[2] === 'Token usage';
      if (tokens !== (pair[1] === 'Gemini 2.5 Pro')) throw new Error('xmodbench: changed Table 11 unit');
      const metric = tokens ? 'runTokens' : 'runHours';
      const record: Record<string, number> = {};
      for (const [index, cell] of values.entries()) {
        const m = cell.match(/^(\d+(?:\.\d+)?)(M?)$/);
        if (!m || (m[2] === 'M') !== tokens) throw new Error('xmodbench: unexpected unit for ' + label);
        record[usageKey(index, metric)] = Number(m[1]) * (tokens ? 1_000_000 : 1);
      }
      usage.set(pair[1], record);
    }
    if (usage.size !== 2) throw new Error('xmodbench: incomplete Table 11');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(No Context|Human)$/i.test(raw)) continue;

      const metrics: Record<string, number> = {};
      let complete = true;
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v === undefined) {
          complete = false;
          break;
        }
        metrics[PART_KEYS[i]] = v;
      }
      // Exclude vision-only baselines (Qwen2.5-VL, Intern3.5-VL) that omit all four audio configurations.
      if (!complete) continue;

      const stdVal = firstNum(r[12]);
      const avg = firstNum(r[13]);
      if (avg === undefined) continue;
      if (stdVal !== undefined) metrics.modalityDispersion = stdVal;
      if (usage.has(raw)) {
        Object.assign(metrics, usage.get(raw));
        usage.delete(raw);
      }

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: avg,
        metrics,
      });
    }

    if (usage.size) throw new Error('xmodbench: unmatched Table 11 model');
    if (rows.length < 13) throw new Error(`xmodbench: expected 13 tri-modal rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
