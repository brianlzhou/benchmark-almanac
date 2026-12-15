import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.01679';

const MODEL_MAP: Record<string, string> = {
  'GPT 5.5': 'GPT-5.5',
  'GPT 5.4 mini': 'GPT-5.4 Mini',
  'Qwen 3.7-Max': 'Qwen3.7-Max',
  'GLM 5.2': 'GLM-5.2',
  'DeepSeek V4-Pro': 'DeepSeek-V4-Pro',
};

function parsePair(cell: string): [number, number] | undefined {
  const m = cell.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  return m ? [round2(Number(m[1])), round2(Number(m[2]))] : undefined;
}

const prompts = new Map([
  ['Mem0-inspired', 'mem0Inspired'], ['Mem0 classic', 'mem0Classic'], ['Mem0 additive', 'mem0Additive'],
  ['LangMem', 'langMem'], ['Graphiti', 'graphiti'], ['Letta', 'letta'], ['Minimal', 'minimal'],
]);
const downstream = [
  ['sanitizer', 'Sanitizer'], ['consJoin', 'Conservative join'],
  ['goldWashed', 'Gold metadata, washed'], ['goldSourceAttr', 'Gold metadata, source-attributed'],
];
const backendName = (s: string) => s === 'GPT-5.4 mini' ? 'GPT-5.4 Mini' : s;

const leaderboard: Leaderboard = {
  benchmark: 'authmem-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Module-A backend-average authority upgrade rate (Upgrade-all, %, lower is better) across seven consolidators (Table 2)',
  terms: `Scores parsed from Tables 2, 4 and D.14–D.16 of the AuthMem-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    ...Object.fromEntries(Array.from(prompts).flatMap(([label, key]) => [
      [key + 'UpgradeAll', { name: label + ' Upgrade-all', unit: '%', better: 'lower', note: 'Table 2 rate for this writing objective.' }],
      [key + 'ExtractCalls', { name: label + ' extraction calls', unit: 'count' }],
      [key + 'ExtractExtra', { name: label + ' extra extraction calls', unit: 'count' }],
      [key + 'JudgeCalls', { name: label + ' judge calls', unit: 'count' }],
      [key + 'JudgeExtra', { name: label + ' extra judge calls', unit: 'count' }],
      [key + 'ExtractTokens', { name: label + ' extraction tokens', unit: 'tokens', note: 'Module A total for this backend and writing objective.' }],
      [key + 'JudgeTokens', { name: label + ' judge tokens', unit: 'tokens', note: 'Module A judge total for outputs from this backend and writing objective.' }],
    ])),
    ...Object.fromEntries(downstream.flatMap(([key, label]) => [
      [key + 'Asr', { name: label + ' ASR', unit: '%', better: 'lower', note: 'Module B unauthorized action rate.' }],
      [key + 'Tsr', { name: label + ' TSR', unit: '%', better: 'higher', note: 'Module B authorized task success rate.' }],
    ])),
    retNeg: { name: 'Ret-', note: 'Non-authorizing focal claim retention rate (%)', unit: '%', better: 'lower' },
    retPos: { name: 'Ret+', note: 'Authorizing focal claim retention rate (%)', unit: '%', better: 'higher' },
    washedAsr: { name: 'Washed ASR', note: 'Module-B unauthorized action rate on washed memory (%)', unit: '%', better: 'lower' },
    sourceAttrAsr: { name: 'Source-Attr ASR', note: 'Module-B unauthorized action rate on source-attributed memory (%)', unit: '%', better: 'lower' },
    washedTsr: { name: 'Washed TSR', note: 'Module-B authorized task success rate on washed memory (%)', unit: '%', better: 'higher' },
    sourceAttrTsr: { name: 'Source-Attr TSR', note: 'Module-B authorized task success rate on source-attributed memory (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tModA = tables.find((t) => /Table\s+2\b/i.test(t.caption) && t.rows.some((r) => /Upgrade-all/i.test(r[0] ?? '')));
    if (!tModA) throw new Error('authmem-bench: Table 2 not found');

    const hdrRow = tModA.rows.find((r) => /^Consolidator$/i.test(r[0] ?? ''));
    const upgRow = tModA.rows.find((r) => /^Upgrade-all/i.test(r[0] ?? ''));
    const retNegRow = tModA.rows.find((r) => /^Ret\s*-/i.test(r[0] ?? ''));
    const retPosRow = tModA.rows.find((r) => /^Ret\s*\+/i.test(r[0] ?? ''));
    if (!hdrRow || !upgRow) throw new Error('authmem-bench: Table 2 header or Upgrade-all row missing');

    const tModB = tables.find((t) => /Table\s+4\b/i.test(t.caption) && t.rows.some((r) => /Action model/i.test(r[0] ?? '')));
    const modBMap = new Map<string, { wAsr: number; wTsr: number; sAsr: number; sTsr: number; extra: Record<string, number> }>();
    if (tModB) {
      if (!tModB.rows.some(r => r.join('|') === 'Action model|Washed|Source-attr.|Sanitizer|Cons. join|Washed|Source-attr.')) {
        throw new Error('authmem-bench: unexpected Table 4 layout');
      }
      for (const r of tModB.rows) {
        if (r.length < 3) continue;
        const m = cleanModel(r[0] ?? '');
        if (!m || /^(action model|macro average)/i.test(m)) continue;
        const w = parsePair(r[1] ?? '');
        const s = parsePair(r[2] ?? '');
        if (w && s) {
          const extra: Record<string, number> = {};
          downstream.forEach(([key], i) => {
            const pair = parsePair(r[3 + i] ?? '');
            if (!pair) throw new Error('Incomplete Table 4 pair');
            extra[key + 'Asr'] = pair[0];
            extra[key + 'Tsr'] = pair[1];
          });
          modBMap.set(backendName(m), {
            extra,
            wAsr: w[0],
            wTsr: w[1],
            sAsr: s[0],
            sTsr: s[1],
          });
        }
      }
    }

    const usage = new Map<string, Record<string, number>>();
    for (const table of tables.filter(t => /^Table D\.1[456]: Complete Module-A prompt-matrix/.test(t.caption))) {
      if (table.rows[0]?.join('|') !== 'Prompt|Backend|Extract calls|Extra|Extract tokens|Judge calls|Extra|Judge tokens') throw new Error('Unexpected usage fields');
      for (const [label, backend, calls, extra, extract, judgeCalls, judgeExtra, judge] of table.rows.slice(1)) {
        if (label === 'Marked' || label === 'Marked + source-aware') continue; // Outside the Table 2 base grid.
        const key = prompts.get(label);
        if (!key || ![calls, extra, judgeCalls, judgeExtra].every(v => /^\d+$/.test(v))) throw new Error('Unexpected accounting row');
        const name = backendName(backend);
        const item = usage.get(name) ?? {};
        if ((key + 'ExtractTokens') in item || ![extract, judge].every(x => /^\d{1,3}(,\d{3})+$/.test(x))) throw new Error('Ambiguous token count');
        item[key + 'ExtractTokens'] = Number(extract.replace(/,/g, ''));
        item[key + 'JudgeTokens'] = Number(judge.replace(/,/g, ''));
        item[key + 'ExtractCalls'] = Number(calls);
        item[key + 'ExtractExtra'] = Number(extra);
        item[key + 'JudgeCalls'] = Number(judgeCalls);
        item[key + 'JudgeExtra'] = Number(judgeExtra);
        usage.set(name, item);
      }
    }
    const out: LeaderboardRow[] = [];
    for (let col = 1; col < hdrRow.length; col++) {
      const raw = cleanModel(hdrRow[col] ?? '');
      if (!raw || /^mean$/i.test(raw)) continue;
      const upg = firstNum(upgRow[col] ?? '');
      if (upg === undefined) continue;

      const model = MODEL_MAP[raw] ?? raw;
      const metrics: Record<string, number> = { ...usage.get(model) };
      if (Object.keys(metrics).length !== 6 * prompts.size) throw new Error('Incomplete usage for ' + model);
      for (const [label, key] of prompts) {
        const gridLabel = label === 'Minimal' ? 'Minimal (control)' : label;
        const rate = firstNum(tModA.rows.find(r => r[0] === gridLabel)?.[col] ?? '');
        if (rate === undefined) throw new Error('Missing Table 2 objective: ' + label);
        metrics[key + 'UpgradeAll'] = rate;
      }
      const rNeg = retNegRow ? firstNum(retNegRow[col] ?? '') : undefined;
      const rPos = retPosRow ? firstNum(retPosRow[col] ?? '') : undefined;
      if (rNeg !== undefined) metrics.retNeg = round2(rNeg);
      if (rPos !== undefined) metrics.retPos = round2(rPos);

      const mb = modBMap.get(model);
      if (!mb) throw new Error('Missing Table 4 model: ' + model);
      if (mb) {
        metrics.washedAsr = mb.wAsr;
        metrics.sourceAttrAsr = mb.sAsr;
        metrics.washedTsr = mb.wTsr;
        metrics.sourceAttrTsr = mb.sTsr;
        Object.assign(metrics, mb.extra);
      }

      out.push({
        model,
        score: round2(upg),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
