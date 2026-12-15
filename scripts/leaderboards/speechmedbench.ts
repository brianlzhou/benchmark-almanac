import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1428.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen2-Audio': 'Qwen2-Audio-7B-Instruct',
  'GLM4-Voice': 'GLM-4-Voice-9B',
  'Qwen2.5-Omni': 'Qwen2.5-Omni (size unspecified)',
  'MiniCPM-o 2.6': 'MiniCPM-o-2_6',
};

const board: Leaderboard = {
  benchmark: 'speechmedbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1428/',
  feed: FEED,
  terms: 'Table 2 from the SpeechMedBench ACL 2026 paper (2026.acl-long.1428, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean score (%) across all five SpeechMedBench Single-turn QA (CMB, CME, Ency) and Multi-turn Conversation (MedDG, AIHospital) tasks from Table 2 for models with complete task scores, with safety and Wild metrics in stats.',
  parts: {
    cmb: { name: 'CMB', group: 'Single-turn QA', unit: '%' },
    cme: { name: 'CME', group: 'Single-turn QA', unit: '%' },
    ency: { name: 'Ency', group: 'Single-turn QA', unit: '%' },
    meddg: { name: 'MedDG', group: 'Multi-turn Conversation', unit: '%' },
    aihospital: { name: 'AIHospital', group: 'Multi-turn Conversation', unit: '%' },
  },
  stats: {
    safety: { name: 'Safety Risk Score', unit: 'score', better: 'lower' },
    respLen: { name: 'Wild Response Length', unit: 'count' },
    convNum: { name: 'Wild Conversation Turns', unit: 'count' },
    vote: { name: 'Wild Human Votes', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Single-turn Q&A\s+Multi-turn Conversation\s+Wild/, /Table 2:\s*Evaluation results of various models/, 6000);
    const rows: LeaderboardRow[] = [];

    const CASCADE_LLMS = new Set(['HuatuoGPT2', 'DISC-MedLLM', 'Zhongjing', 'Baichuan2-7B']);

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:LLMs\+ASR|\+T T S|SpeechLMs|OmniLMs|Ours)\s+)?([A-Za-z][A-Za-z0-9.\- ∗*]+?)\s{2,}(\d+\.\d+|-)\s+(\d+\.\d+|-)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+)\s*$/,
      );
      if (!m) continue;
      if (m[2] === '-' || m[3] === '-') continue;
      // Note: ∗ marks models whose pretraining/training data includes medical data (not fine-tuned on SpeechMedBench).
      const raw = cleanCell(m[1]).replace(/^(?:LLMs\+ASR|\+T T S|SpeechLMs|OmniLMs|Ours)\s+/i, '').replace(/[∗*]+$/g, '').trim();
      const cmb = Number(m[2]), cme = Number(m[3]), ency = Number(m[4]);
      const safety = Number(m[5]), meddg = Number(m[6]), aihospital = Number(m[7]);
      const respLen = Number(m[8]), convNum = Number(m[9]), vote = Number(m[10]);
      const score = round((cmb + cme + ency + meddg + aihospital) / 5, 2);
      const metrics = {
        cmb: round(cmb, 2),
        cme: round(cme, 2),
        ency: round(ency, 2),
        meddg: round(meddg, 2),
        aihospital: round(aihospital, 2),
        safety: round(safety, 2),
        respLen: round(respLen, 2),
        convNum: round(convNum, 2),
        vote,
      };
      if (CASCADE_LLMS.has(raw)) {
        rows.push({
          model: `${raw} (SenseVoice + CosyVoice)`,
          models: ['SenseVoice', MODEL_MAP[raw] ?? guardSnapshot(raw), 'CosyVoice'],
          score,
          metrics,
        });
      } else {
        rows.push({
          model: MODEL_MAP[raw] ?? guardSnapshot(raw),
          score,
          metrics,
        });
      }
    }

    if (rows.length < 12) throw new Error(`speechmedbench: expected 12 complete rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
