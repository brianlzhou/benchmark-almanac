import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.09270';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Gemini-3-Flash': 'gemini-3-flash',
  'Phi-4-Multimodal-Instruct': 'phi-4-multimodal',
  'Voxtral-Small': 'voxtral-small',
  'MiDashengLM': 'midashenglm-7b',
  'Qwen2-Audio-7B-Instruct': 'qwen2-audio-7b-instruct',
  'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
  'Qwen3-Omni-30B-A3B-Instruct': 'qwen3-omni-30b-a3b',
};

export default {
  benchmark: 'mcga',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MCGA (arXiv:2601.09270, Tables 3 to 8), licensed under CC BY-NC-SA 4.0.',
  parts: {
    asr_acc: { name: 'ASR (100 - CER)', group: 'Tasks', unit: '%', better: 'higher' },
    s2tt_llmb: { name: 'S2TT LLM-B', group: 'Tasks', unit: '%', better: 'higher' },
    sec_ecf: { name: 'SEC ECF', group: 'Tasks', unit: '%', better: 'higher' },
    sqa_f1: { name: 'SQA F1', group: 'Tasks', unit: '%', better: 'higher' },
    su_acc: { name: 'SU Accuracy', group: 'Tasks', unit: '%', better: 'higher' },
    sr_acc: { name: 'SR Accuracy', group: 'Tasks', unit: '%', better: 'higher' },
  },
  stats: {
    genreShiCer: { name: 'Shi character error rate', unit: '%' },
    genreCiCer: { name: 'Ci character error rate', unit: '%' },
    genreQuCer: { name: 'Qu character error rate', unit: '%' },
    genreFuCer: { name: 'Fu character error rate', unit: '%' },
    genreWenCer: { name: 'Wen character error rate', unit: '%' },
    cerTrain: { name: 'Training split character error rate', unit: '%' },
    cerValid: { name: 'Validation split character error rate', unit: '%' },
    cerQualityAverage: { name: 'Reported quality check average CER', unit: '%' },
    translationComet: { name: 'Translation COMET', unit: 'score' },
    beautyForm: { name: 'Beauty of form', unit: 'score' },
    beautyMeaning: { name: 'Beauty of meaning', unit: 'score' },
    beautySound: { name: 'Beauty of sound', unit: 'score' },
    ecfP: { name: 'ECF persona identification', unit: 'score' },
    ecfG: { name: 'ECF global emotional tone', unit: 'score' },
    ecfS: { name: 'ECF sentence-level emotion', unit: 'score' },
    textQA: { name: 'Text QA', unit: '%' },
    textLU: { name: 'Text language understanding', unit: '%' },
    textLR: { name: 'Text language reasoning', unit: '%' },
    cmc: { name: 'Cross-modal consistency', unit: '%' },
    asr_cer: { name: 'ASR CER', unit: '%', better: 'lower' },
  },
  headline:
    'Mean percentage score across all six classical Chinese audio tasks (Table 3 aggregate Score out of 600 divided by 6, where ASR contributes 100 minus CER) on the MCGA test set from arXiv:2601.09270. Higher is better.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Performance Comparison of Different MLLMs on the MCGA Test Set/i.test(t.caption) &&
        t.rows.some((r) => /Gemini-3-Flash/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('mcga: Table 3 not found');

    const detailTables = [
      [4, 'Models|Shi|Ci|Qu|Fu|Wen', [[1, 'genreShiCer'], [2, 'genreCiCer'], [3, 'genreQuCer'], [4, 'genreFuCer'], [5, 'genreWenCer']]],
      [5, 'Models|Train|Valid|Test|Avg.', [[1, 'cerTrain'], [2, 'cerValid'], [4, 'cerQualityAverage']]],
      [6, 'Models|COMET|BF|BM|BS|LLM-B', [[1, 'translationComet'], [2, 'beautyForm'], [3, 'beautyMeaning'], [4, 'beautySound']]],
      [7, 'Models|ECF-P|ECF-G|ECF-S|ECF', [[1, 'ecfP'], [2, 'ecfG'], [3, 'ecfS']]],
      [8, 'Models|SQA|SU|SR|QA|LU|LR|CMC', [[4, 'textQA'], [5, 'textLU'], [6, 'textLR'], [7, 'cmc']]],
    ] as const;
    const details = new Map<string, Record<string, number>>();
    for (const [number, header, columns] of detailTables) {
      const data = tables.find((t) => t.caption.startsWith('Table ' + number + ':') && t.rows[0]?.join('|') === header);
      for (const r of data?.rows.slice(1) ?? []) {
        if (!r[0]) continue;
        const values = details.get(r[0]) ?? {};
        for (const [pos, key] of columns) {
          const cell = r[pos];
          if (/^\d+(?:\.\d+)?$/.test(cell)) values[key] = Number(cell);
        }
        details.set(r[0], values);
      }
    }
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source MLLMs$/i.test(heading)) open = true;
        else if (/^Closed-source MLLMs$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|Closed-source MLLMs|Open-source MLLMs)$/i.test(raw)) continue;
      // Columns: Model | ASR CER | S2TT LLM-B | SEC ECF | SQA F1 | SU Acc | SR Acc | Score (out of 600)
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 7) continue;
      const [cer, llmB, ecf, sqaF1, suAcc, srAcc, totalScore] = nums;
      const model =
        raw === 'GPT-4o-mini-Audio'
          ? 'GPT-4o-mini-Audio (snapshot unspecified)'
          : raw;

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model,
        score: round(totalScore / 6, 2),
        metrics: {
          ...details.get(raw),
          asr_acc: round(100 - cer, 2),
          s2tt_llmb: llmB,
          sec_ecf: ecf,
          sqa_f1: sqaF1,
          su_acc: suAcc,
          sr_acc: srAcc,
          asr_cer: cer,
        },
      });
    }
    if (rows.length !== 10) {
      throw new Error(`mcga: expected 10 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
