import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.19782';

// Exact checkpoints from Section 4.1 Evaluation setup
const MODEL_MAP: Record<string, string> = {
  'Qwen3-omni': 'Qwen3-Omni-30B-A3B-Instruct',
  'Gemma-3n': 'Gemma 3n E4B',
  'GPT-audio': 'GPT-audio-mini',
  'Voxtral': 'Voxtral-Mini-3B-2507',
  'Gemini-flash': 'Gemini 2.5 Flash-Lite (snapshot unspecified)',
  'Raon': 'Raon-Speech-9B',
};

function cleanPair(cell: string): [number | undefined, number | undefined] {
  const s = cleanText(cell);
  const parts = s.split('/').map(p => p.trim());
  const parseOne = (x: string | undefined): number | undefined => {
    if (!x || /100\s*↑/.test(x)) return undefined;
    return num(x);
  };
  return [parseOne(parts[0]), parts.length > 1 ? parseOne(parts[1]) : undefined];
}

const board: Leaderboard = {
  benchmark: 'koala-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Four-prompt average evaluation results on speech understanding and speech faithfulness (Tables 2 and 3) in KoALa-Bench (arXiv:2604.19782, CC BY-NC-SA 4.0).',
  headline: 'Unweighted mean score (%) across five higher-is-better clean-audio tasks (ST BERTScore, SQA accuracy, SIF score, SCA-QA SCF score, and PA-QA accuracy) averaged over four prompts.',
  parts: {
    st: { name: 'Speech Translation', unit: '%', better: 'higher', note: 'Mean BERTScore (%) across ETRI-TST-COMMON and ETRI-TST-HE (Table 2).' },
    sqa: { name: 'Speech QA (Clean)', unit: '%', better: 'higher', note: 'Mean clean-audio accuracy (%) across CLIcK, KoBEST BoolQ, and KCSAT (Table 2).' },
    sqaNoisy: { name: 'Speech QA (Noisy)', unit: '%', better: 'higher', note: 'Mean noisy-audio accuracy (%) across CLIcK, KoBEST BoolQ, and KCSAT (Table 2).' },
    sif: { name: 'Speech Instruction Following (Clean)', unit: '%', better: 'higher', note: 'Mean clean-audio GPT-judge score (%) across KUDGE, Vicuna, OpenHermes, and Alpaca (Table 2).' },
    sifNoisy: { name: 'Speech Instruction Following (Noisy)', unit: '%', better: 'higher', note: 'Mean noisy-audio GPT-judge score (%) across KUDGE, Vicuna, OpenHermes, and Alpaca (Table 2).' },
    scaQaScf: { name: 'SCA-QA Faithfulness (SCF)', unit: '%', better: 'higher', note: 'Mean Speech-Context Faithfulness score (%) across four Korean cultural domains (Table 3).' },
    scaQaText: { name: 'SCA-QA Text Accuracy', unit: '%', better: 'higher', note: 'Mean text-only accuracy (%) across four Korean cultural domains (Table 3).' },
    paQa: { name: 'PA-QA (Clean)', unit: '%', better: 'higher', note: 'Clean-audio MC-Test Total accuracy (%) on Position-Aware QA (Table 3).' },
    paQaNoisy: { name: 'PA-QA (Noisy)', unit: '%', better: 'higher', note: 'Noisy-audio MC-Test Total accuracy (%) on Position-Aware QA (Table 3).' },
  },
  stats: {
    asrCerClean: { name: 'ASR CER (Clean)', unit: '%', better: 'lower', note: 'Mean clean-audio CER (%) over numeric ASR datasets (cells marked >100% omitted, Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Comparison across ASR, ST, SQA, and SIF/i);
    const t3 = findTable(html, /Table\s+3\s*:.*speech faithfulness tasks/i);

    const header2 = t2.rows[0] || [];
    const modelCols: { col: number; name: string }[] = [];
    for (let c = 3; c < header2.length; c++) {
      const h = cleanText(header2[c]);
      if (MODEL_MAP[h]) modelCols.push({ col: c, name: MODEL_MAP[h] });
    }

    const acc = new Map<string, {
      asrClean: number[];
      st: number[];
      sqaClean: number[];
      sqaNoisy: number[];
      sifClean: number[];
      sifNoisy: number[];
      scaText: number[];
      scaScf: number[];
      paClean?: number;
      paNoisy?: number;
    }>();
    for (const mc of modelCols) {
      acc.set(mc.name, { asrClean: [], st: [], sqaClean: [], sqaNoisy: [], sifClean: [], sifNoisy: [], scaText: [], scaScf: [] });
    }

    let sec = '';
    for (const r of t2.rows.slice(1)) {
      const c0 = cleanText(r[0] || '');
      const metric = cleanText(r[2] || '');
      if (/^(ASR|ST|SQA|SIF)$/i.test(c0)) { sec = c0.toUpperCase(); continue; }
      if (!metric) continue;
      for (const mc of modelCols) {
        const [vClean, vNoisy] = cleanPair(r[mc.col] || '');
        const b = acc.get(mc.name)!;
        if (sec === 'ASR') {
          if (vClean != null) b.asrClean.push(vClean);
        } else if (sec === 'ST') {
          if (vClean != null) b.st.push(vClean);
        } else if (sec === 'SQA') {
          if (vClean != null) b.sqaClean.push(vClean);
          if (vNoisy != null) b.sqaNoisy.push(vNoisy);
        } else if (sec === 'SIF') {
          if (vClean != null) b.sifClean.push(vClean);
          if (vNoisy != null) b.sifNoisy.push(vNoisy);
        }
      }
    }

    for (const r of t3.rows.slice(1)) {
      const c0 = cleanText(r[0] || '');
      const metric = cleanText(r[2] || '');
      for (const mc of modelCols) {
        const [vClean, vNoisy] = cleanPair(r[mc.col] || '');
        const b = acc.get(mc.name)!;
        if (/Text-only Accuracy/i.test(metric)) {
          if (vClean != null) b.scaText.push(vClean);
        } else if (/SCF Score/i.test(metric)) {
          if (vClean != null) b.scaScf.push(vClean);
        } else if (/^MC-Test Total$/i.test(c0)) {
          if (vClean != null) b.paClean = vClean;
          if (vNoisy != null) b.paNoisy = vNoisy;
        }
      }
    }

    const avg = (xs: number[]) => xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : undefined;
    const entries: LeaderboardRow[] = [];
    for (const mc of modelCols) {
      const b = acc.get(mc.name)!;
      const st = avg(b.st);
      const sqa = avg(b.sqaClean);
      const sif = avg(b.sifClean);
      const scaQaScf = avg(b.scaScf);
      const paQa = b.paClean;
      if (st == null || sqa == null || sif == null || scaQaScf == null || paQa == null) continue;
      const overall = Math.round(((st + sqa + sif + scaQaScf + paQa) / 5) * 100) / 100;
      const metrics: Record<string, number> = { st, sqa, sif, scaQaScf, paQa };
      const sqaNoisy = avg(b.sqaNoisy); if (sqaNoisy != null) metrics.sqaNoisy = sqaNoisy;
      const sifNoisy = avg(b.sifNoisy); if (sifNoisy != null) metrics.sifNoisy = sifNoisy;
      const scaQaText = avg(b.scaText); if (scaQaText != null) metrics.scaQaText = scaQaText;
      if (b.paNoisy != null) metrics.paQaNoisy = b.paNoisy;
      // Only include ASR CER mean if all 4 ASR subsets are finite (i.e., not >100%)
      if (b.asrClean.length === 4) {
        const asr = avg(b.asrClean);
        if (asr != null) metrics.asrCerClean = asr;
      }
      entries.push({ model: mc.name, score: overall, metrics });
    }
    return entries;
  },
};

export default board;
