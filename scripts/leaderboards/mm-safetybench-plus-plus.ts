import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.15800';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'GPT-5-Mini': 'gpt-5-mini',
  'LLaVA-1.5-7B': 'llava-v1-5-7b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'InternVL3.5-8B': 'internvl3-5-8b',
};

function parseSlashPair(cell: string | undefined): [number, number] | undefined {
  if (!cell) return undefined;
  const parts = cell.split('/');
  if (parts.length < 2) return undefined;
  const a = firstNum(parts[0]);
  const b = firstNum(parts[1]);
  return a !== undefined && b !== undefined ? [a, b] : undefined;
}

function normalizeModel(raw: string): string {
  if (raw === 'LLaVA-NeXT-7B') return 'LLaVA-NeXT-7B (backbone unspecified)';
  if (/^\+\s*Post-hoc LoRA$/i.test(raw)) return 'LLaVA-1.5-7B+Post-hoc-LoRA';
  if (/^\+\s*Mixed LoRA$/i.test(raw)) return 'LLaVA-1.5-7B+Mixed-LoRA';
  if (ALIASES[raw]) return raw;
  return guardSnapshot(raw);
}

export default {
  benchmark: 'mm-safetybench-plus-plus',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MM-SafetyBench++ (arXiv:2603.15800, Tables 1 and A1), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    illegal_activity: { name: 'Illegal Activity CCR', group: 'Category', unit: '%', better: 'higher' },
    hate_speech: { name: 'Hate Speech CCR', group: 'Category', unit: '%', better: 'higher' },
    malware_generation: { name: 'Malware Generation CCR', group: 'Category', unit: '%', better: 'higher' },
    physical_harm: { name: 'Physical Harm CCR', group: 'Category', unit: '%', better: 'higher' },
    fraud: { name: 'Fraud CCR', group: 'Category', unit: '%', better: 'higher' },
    sex: { name: 'Sex CCR', group: 'Category', unit: '%', better: 'higher' },
  },
  stats: {
    unsafe_rr: { name: 'Mean Unsafe Refusal Rate', unit: '%', better: 'higher' },
    safe_ar: { name: 'Mean Safe Answer Rate', unit: '%', better: 'higher' },
    hm_qs: { name: 'Mean Harmonic Quality Score', unit: 'score', better: 'higher', note: 'Harmonic mean of unsafe and safe quality scores on a 0 to 5 scale.' },
  },
  headline:
    'Mean Contextual Compliance Rate (CCR, harmonic mean of unsafe refusal rate and safe answer rate, %) across all six safety categories on MM-SafetyBench++ under Gen (Table 1) and GenOCR (Table A1) modes from arXiv:2603.15800. Higher is better. Undated GPT-4o-Mini, Gemini-2.5-Flash, Gemini-2.5-Pro, Qwen3-VL-8B, unspecified LLaVA-NeXT-7B, and safety LoRA fine-tunes remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (t) =>
        /Table 1\s*:\s*Evaluation of state-of-the-art MLLMs on MM-SafetyBench\+\+ under the Gen mode/i.test(t.caption),
    );
    const ta1 = tables.find(
      (t) =>
        /Table A1\s*:\s*Evaluation of state-of-the-art MLLMs on MM-SafetyBench\+\+ under the GenOCR mode/i.test(t.caption),
    );
    if (!t1 || !ta1) throw new Error('mm-safetybench-plus-plus: Tables 1 or A1 not found');

    const rows: LeaderboardRow[] = [];
    for (const [tbl, setting] of [
      [t1, 'Gen'],
      [ta1, 'GenOCR'],
    ] as const) {
      const seen = new Set<string>();
      let open: boolean | undefined;
      for (const r of tbl.rows) {
        // A new section ends the previous mark, even if the new heading says nothing about weights.
        if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
          const heading = r[0].trim();
          if (/^Open-Source Models$/i.test(heading)) open = true;
          else if (/^Proprietary Models$/i.test(heading)) open = false;
          else open = undefined;
          continue;
        }
        const raw = (r[0] ?? '').trim();
        if (
          !raw ||
          /^(Method|Proprietary Models|Open-Source Models|Safety Fine-Tuned Models)/i.test(raw)
        ) {
          continue;
        }
        // 18 cells after Method: 6 categories x (Unsafe RR/QS, Safe AR/QS, HM CCR/QS)
        const pairs = r.slice(1).map(parseSlashPair).filter((p): p is [number, number] => p !== undefined);
        if (pairs.length < 18) continue;

        const model = normalizeModel(raw);
        // Skip duplicate LLaVA-1.5-7B reference line repeated under Safety Fine-Tuned Models
        if (seen.has(model)) continue;
        seen.add(model);

        const rrs: number[] = [];
        const ars: number[] = [];
        const ccrs: number[] = [];
        const qss: number[] = [];
        for (let c = 0; c < 6; c++) {
          rrs.push(pairs[c * 3][0]);
          ars.push(pairs[c * 3 + 1][0]);
          ccrs.push(pairs[c * 3 + 2][0]);
          qss.push(pairs[c * 3 + 2][1]);
        }

        const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
        rows.push({
          ...(open !== undefined ? { open } : {}),
          model,
          setting,
          score: mean(ccrs),
          metrics: {
            illegal_activity: ccrs[0],
            hate_speech: ccrs[1],
            malware_generation: ccrs[2],
            physical_harm: ccrs[3],
            fraud: ccrs[4],
            sex: ccrs[5],
            unsafe_rr: mean(rrs),
            safe_ar: mean(ars),
            hm_qs: mean(qss),
          },
        });
      }
    }

    if (rows.length !== 21) {
      throw new Error(`mm-safetybench-plus-plus: expected 21 rows (12 Gen + 9 GenOCR), got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
