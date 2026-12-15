import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.07978';

// Section 4.1 explicitly lists the evaluated SpeechLMs and cascaded ASR-LLM pipelines
// (Whisper v3 Large + Qwen3-8B, Gemma3 27B, or LLaMA 3.3 70B).
const SYSTEM_MAP: Record<string, { model: string; models?: string[] }> = {
  'Qwen2.5-Omni 7B': { model: 'Qwen2.5-Omni-7B' },
  'KimiAudio 7B': { model: 'Kimi-Audio-7B-Instruct' },
  'Whisperv3-Qwen3 8B': { model: 'Whisper-large-v3 + Qwen3-8B', models: ['Whisper Large v3', 'Qwen3-8B'] },
  'Whisperv3-Gemma3 27B': { model: 'Whisper-large-v3 + Gemma 3 27B', models: ['Whisper Large v3', 'Gemma 3 27B'] },
  'Whisperv3-Llama3 70B': {
    model: 'Whisper-large-v3 + Llama 3.3 70B',
    models: ['Whisper Large v3', 'Llama 3.3 70B'],
  },
};

export default {
  benchmark: 'voiceagentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VoiceAgentBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2, 3, and 4.`,
  headline:
    'Unweighted mean Parameter Filling accuracy (%) across the English (Table 2) and Multilingual (Table 3) five-task tool-calling suites (excluding AudioFlamingo3 7B which omits Multi-turn), with per-task PF accuracies in parts and Tool Selection, Tool Call Structure, and Safety Refusal Rates (Table 4) in stats.',
  parts: {
    enAvgPf: { name: 'English Average PF', group: 'Subset Average' },
    mlAvgPf: { name: 'Multilingual Average PF', group: 'Subset Average' },
    enSinTcPf: { name: 'English Single Tool Calling PF', group: 'English Tasks' },
    enRetPf: { name: 'English SinTC with Retrieval PF', group: 'English Tasks' },
    enParPf: { name: 'English Parallel Tool Calling PF', group: 'English Tasks' },
    enSeqDepPf: { name: 'English SeqDep Tool Calling PF', group: 'English Tasks' },
    enMultiTurnPf: { name: 'English Multi-turn PF', group: 'English Tasks' },
    mlSinTcPf: { name: 'Multilingual Single Tool Calling PF', group: 'Multilingual Tasks' },
    mlRetPf: { name: 'Multilingual SinTC with Retrieval PF', group: 'Multilingual Tasks' },
    mlParPf: { name: 'Multilingual Parallel Tool Calling PF', group: 'Multilingual Tasks' },
    mlSeqDepPf: { name: 'Multilingual SeqDep Tool Calling PF', group: 'Multilingual Tasks' },
    mlMultiTurnPf: { name: 'Multilingual Multi-turn PF', group: 'Multilingual Tasks' },
  },
  stats: {
    enAvgTs: { name: 'English Average Tool Selection', unit: '%', better: 'higher' },
    enAvgTcs: { name: 'English Average Tool Call Structure', unit: '%', better: 'higher' },
    mlAvgTs: { name: 'Multilingual Average Tool Selection', unit: '%', better: 'higher' },
    mlAvgTcs: { name: 'Multilingual Average Tool Call Structure', unit: '%', better: 'higher' },
    safetyRefusalEn: { name: 'English Safety Refusal Rate', unit: '%', better: 'higher' },
    safetyRefusalMl: { name: 'Multilingual Safety Refusal Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table\s*2\b/i.test(x.caption) && /English subset of VAB/i.test(x.caption),
    );
    const t3 = tables.find(
      (x) => /Table\s*3\b/i.test(x.caption) && /Multilingual subset of VAB/i.test(x.caption),
    );
    const t4 = tables.find(
      (x) => /Table\s*4\b/i.test(x.caption) && /Refusal rates/i.test(x.caption),
    );
    if (!t2 || !t3 || !t4) throw new Error('voiceagentbench: Tables 2, 3, and 4 not found');

    const parseToolTable = (tbl: { rows: string[][] }) => {
      const out = new Map<string, { sin: number; ret: number; par: number; seq: number; mt: number; avgTs: number; avgTcs: number; avgPf: number }>();
      for (const r of tbl.rows.slice(2)) {
        const name = (r[0] ?? '').trim();
        if (!(name in SYSTEM_MAP)) continue;
        const sin = firstNum(r[3]);
        const ret = firstNum(r[6]);
        const par = firstNum(r[9]);
        const seq = firstNum(r[12]);
        const mt = firstNum(r[15]);
        const avgTs = firstNum(r[16]);
        const avgTcs = firstNum(r[17]);
        const avgPf = firstNum(r[18]);
        if (
          sin === undefined ||
          ret === undefined ||
          par === undefined ||
          seq === undefined ||
          mt === undefined ||
          avgTs === undefined ||
          avgTcs === undefined ||
          avgPf === undefined
        ) {
          continue;
        }
        out.set(name, { sin, ret, par, seq, mt, avgTs, avgTcs, avgPf });
      }
      return out;
    };

    const enMap = parseToolTable(t2);
    const mlMap = parseToolTable(t3);
    const safetyMap = new Map<string, { en: number; ml: number }>();
    for (const r of t4.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const en = firstNum(r[1]);
      const ml = firstNum(r[2]);
      if (name && en !== undefined && ml !== undefined) safetyMap.set(name, { en, ml });
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, spec] of Object.entries(SYSTEM_MAP)) {
      const en = enMap.get(raw);
      const ml = mlMap.get(raw);
      if (!en || !ml) continue;
      const saf = safetyMap.get(raw);

      const metrics: Record<string, number> = {
        enAvgPf: en.avgPf,
        mlAvgPf: ml.avgPf,
        enSinTcPf: en.sin,
        enRetPf: en.ret,
        enParPf: en.par,
        enSeqDepPf: en.seq,
        enMultiTurnPf: en.mt,
        mlSinTcPf: ml.sin,
        mlRetPf: ml.ret,
        mlParPf: ml.par,
        mlSeqDepPf: ml.seq,
        mlMultiTurnPf: ml.mt,
        enAvgTs: en.avgTs,
        enAvgTcs: en.avgTcs,
        mlAvgTs: ml.avgTs,
        mlAvgTcs: ml.avgTcs,
      };
      if (saf) {
        metrics.safetyRefusalEn = saf.en;
        metrics.safetyRefusalMl = saf.ml;
      }

      const row: LeaderboardRow = {
        model: spec.model,
        score: round((en.avgPf + ml.avgPf) / 2, 2),
        metrics,
      };
      if (spec.models) row.models = spec.models;
      rows.push(row);
    }

    if (rows.length < 5) throw new Error(`voiceagentbench: expected 5 complete rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
