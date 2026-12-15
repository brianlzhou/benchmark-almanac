import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-demo.20.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.naacl-demo.20/';

export default {
  benchmark: 'zhujiu-knowledge',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ZhuJiu-Knowledge (NAACL 2024 Demo, Table 1), licensed under CC BY 4.0.',
  parts: {
    cs_scq: { name: 'Commonsense Choice (SCQ)', group: 'Commonsense Knowledge', unit: 'score', better: 'higher' },
    cs_sqa: { name: 'Commonsense QA (SQA)', group: 'Commonsense Knowledge', unit: 'score', better: 'higher' },
    wk_scq: { name: 'World Choice (SCQ)', group: 'World Knowledge', unit: 'score', better: 'higher' },
    wk_sqa: { name: 'World QA (SQA)', group: 'World Knowledge', unit: 'score', better: 'higher' },
    lk_scq: { name: 'Language Choice (SCQ)', group: 'Language Knowledge', unit: 'score', better: 'higher' },
    lk_sqa: { name: 'Language QA (SQA)', group: 'Language Knowledge', unit: 'score', better: 'higher' },
  },
  stats: {
    entropy_avg: { name: 'Mean Prompt Sensitivity Entropy (H)', unit: 'score', better: 'lower' },
  },
  headline:
    'Mean knowledge score (0 to 100 scale) averaging Multiple-Choice (SCQ) and Generative QA (SQA) scores across Commonsense, World, and Language Knowledge in Table 1 of the ZhuJiu-Knowledge paper (NAACL 2024 Demo), with average prompt-sensitivity entropy H in stats. Higher is better.',
  aliases: {
    'Yi-6B-Chat': 'yi-6b-chat',
    'ChatGLM3-6b': 'chatglm3-6b',
    'Baichuan2-13B-Chat': 'baichuan2-13b-chat',
    'LLaMa2-13b-chat': 'llama-2-chat-13b',
    'LLaMa2-7b-chat': 'llama-2-chat-7b',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Commonsense Knowledge\s+World Knowledge\s+Language Knowledge/i, /Table 1:/i, 3000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    const rows = parsed.map((r) => {
      const [csScq, csSqa, csH, wkScq, wkSqa, wkH, lkScq, lkSqa, lkH] = r.nums;
      return {
        model: r.label,
        score: round((csScq + csSqa + wkScq + wkSqa + lkScq + lkSqa) / 6, 2),
        metrics: {
          cs_scq: csScq,
          cs_sqa: csSqa,
          wk_scq: wkScq,
          wk_sqa: wkSqa,
          lk_scq: lkScq,
          lk_sqa: lkSqa,
          entropy_avg: round((csH + wkH + lkH) / 3, 3),
        },
      };
    });
    if (rows.length !== 14) throw new Error(`zhujiu-knowledge: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
