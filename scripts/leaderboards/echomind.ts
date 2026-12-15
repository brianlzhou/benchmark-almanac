import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.22758';

// Section 4.1 explicitly cites Huang et al. (2025b) for Step-Audio (Step-Audio-Chat) and
// distinguishes Audio-Flamingo3 (Base) from its Thinking and Chat variants.
const MODEL_MAP: Record<string, string> = {
  'Audio-Flamingo3': 'Audio Flamingo 3',
  'GLM-4-voice': 'GLM-4-Voice-9B',
  'Kimi-Audio': 'Kimi-Audio-7B-Instruct',
  'Step-Audio': 'Step-Audio-Chat',
};

export default {
  benchmark: 'echomind',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EchoMind (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 4.`,
  headline:
    'Unweighted mean of the four GPT-4o conversational empathy ratings (1 to 5 scale: Context Fit, Response Naturalness, Colloquialism Degree, Speech Information Relevance) in Table 4, with individual ratings in parts and acoustic understanding, reasoning, and audio response measures in stats.',
  parts: {
    ctxFit: { name: 'Context Fit', group: 'Conversation Quality' },
    respNat: { name: 'Response Naturalness', group: 'Conversation Quality' },
    colloqDeg: { name: 'Colloquialism Degree', group: 'Conversation Quality' },
    speechRel: { name: 'Speech Information Relevance', group: 'Conversation Quality' },
  },
  stats: {
    asrWer: { name: 'ASR Word Error Rate', unit: '%', better: 'lower' },
    asrSemSim: { name: 'ASR Semantic Similarity', unit: '%', better: 'higher' },
    voiceAcc: { name: 'Voice Understanding Accuracy', unit: '%', better: 'higher' },
    reasoningAcc: { name: 'Integrated Reasoning Accuracy', unit: '%', better: 'higher' },
    nisqa: { name: 'Audio NISQA', unit: 'score', better: 'higher' },
    dnmos: { name: 'Audio DNMOS', unit: 'score', better: 'higher' },
    emoAlign: { name: 'Audio Emotion Alignment', unit: '%', better: 'higher' },
    ves: { name: 'Vocal Empathy Score', unit: 'score', better: 'higher' },
    bleu: { name: 'Response BLEU', unit: 'score', better: 'higher' },
    rougeL: { name: 'Response ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'Response METEOR', unit: 'score', better: 'higher' },
    bertScore: { name: 'Response BERTScore', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*4\b/i.test(x.caption) && /EchoMind tasks/i.test(x.caption),
    );
    if (!t) throw new Error('echomind: Table 4 not found');

    const splitIdx = t.rows.findIndex((r) => /Response\s*\(Text\)/i.test(r.join(' ')));
    if (splitIdx < 0) throw new Error('echomind: Table 4 text section not found');

    const topByModel = new Map<string, Record<string, number>>();
    for (const r of t.rows.slice(2, splitIdx)) {
      const m = (r[0] ?? '').trim();
      if (!m || isRefRow(m)) continue;
      const rec: Record<string, number> = {};
      const wer = firstNum(r[1]);
      const semSim = firstNum(r[2]);
      const vAcc = firstNum(r[3]);
      const rAcc = firstNum(r[4]);
      const nisqa = firstNum(r[5]);
      const dnmos = firstNum(r[6]);
      const emo = firstNum(r[7]);
      const ves = firstNum(r[8]);
      if (wer !== undefined) rec.asrWer = wer;
      if (semSim !== undefined) rec.asrSemSim = semSim;
      if (vAcc !== undefined) rec.voiceAcc = vAcc;
      if (rAcc !== undefined) rec.reasoningAcc = rAcc;
      if (nisqa !== undefined) rec.nisqa = nisqa;
      if (dnmos !== undefined) rec.dnmos = dnmos;
      if (emo !== undefined) rec.emoAlign = emo;
      if (ves !== undefined) rec.ves = ves;
      topByModel.set(m, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(splitIdx + 2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const bleu = firstNum(r[1]);
      const rougeL = firstNum(r[2]);
      const meteor = firstNum(r[3]);
      const bertScore = firstNum(r[4]);
      const ctxFit = firstNum(r[5]);
      const respNat = firstNum(r[6]);
      const colloqDeg = firstNum(r[7]);
      const speechRel = firstNum(r[8]);
      if (ctxFit === undefined || respNat === undefined || colloqDeg === undefined || speechRel === undefined) {
        continue;
      }

      const metrics: Record<string, number> = {
        ...(topByModel.get(raw) ?? {}),
        ctxFit,
        respNat,
        colloqDeg,
        speechRel,
      };
      if (bleu !== undefined) metrics.bleu = bleu;
      if (rougeL !== undefined) metrics.rougeL = rougeL;
      if (meteor !== undefined) metrics.meteor = meteor;
      if (bertScore !== undefined) metrics.bertScore = bertScore;

      rows.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round((ctxFit + respNat + colloqDeg + speechRel) / 4, 2),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`echomind: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
