import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.tacl-1.39.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2210.00193';

export default {
  benchmark: 'frmt',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FRMT (ACL Anthology 2023.tacl-1.39, Tables 4 and 5), licensed under CC BY 4.0.',
  parts: {
    ptBleurt: { name: 'Portuguese FRMT BLEURT', group: 'BLEURT', unit: 'score', better: 'higher' },
    zhBleurt: { name: 'Mandarin FRMT BLEURT', group: 'BLEURT', unit: 'score', better: 'higher' },
    ptBleu: { name: 'Portuguese FRMT BLEU', group: 'BLEU', unit: 'score', better: 'higher' },
    zhBleu: { name: 'Mandarin FRMT BLEU', group: 'BLEU', unit: 'score', better: 'higher' },
  },
  stats: {
    ptLexicalAcc: { name: 'Portuguese Lexical Accuracy', unit: '%', better: 'higher' },
    zhLexicalAcc: { name: 'Mandarin Lexical Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean of the Portuguese and Mandarin FRMT BLEURT scores in Table 4 of the FRMT paper (TACL 2023), with per-language FRMT BLEURT and BLEU scores in parts and Table 5 lexical accuracy (%) in stats. Higher is better.',
  aliases: {
    'PaLM 62B': 'palm-62b',
    'PaLM 540B': 'palm-540b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t4Sec = sliceBetween(text, /Lexical\s+Entity\s+Random\s+FRMT/i, /Table 4:\s*FRMT per-bucket/i, 3500);
    const t5Sec = sliceBetween(text, /Table 4:\s*FRMT per-bucket/i, /Table 5:\s*Lexical accuracy/i, 2500);

    const pairRe = /(\d+\.\d+)\s*\((\d+\.\d+)\)/g;
    const ptMap = new Map<string, [number, number]>();
    const zhMap = new Map<string, [number, number]>();
    const order: string[] = [];
    let lang: 'pt' | 'zh' = 'pt';
    for (const line of t4Sec.split(/\r?\n/)) {
      if (/\bzh-CN\b/i.test(line)) {
        lang = 'zh';
        continue;
      }
      const pairs: [number, number][] = [];
      let m: RegExpExecArray | null;
      pairRe.lastIndex = 0;
      let firstIdx = -1;
      while ((m = pairRe.exec(line)) !== null) {
        if (firstIdx < 0) firstIdx = m.index;
        pairs.push([Number(m[1]), Number(m[2])]);
      }
      if (pairs.length !== 7) continue;
      const model = line.slice(0, firstIdx).trim();
      const frmtPair = pairs[6];
      if (lang === 'pt') {
        ptMap.set(model, frmtPair);
        order.push(model);
      } else {
        zhMap.set(model, frmtPair);
      }
    }

    const lexMap = new Map<string, [number, number]>();
    for (const line of t5Sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(UR|M4-UR|M4-Prompts FT|M4-Prompts|PaLM 8B|PaLM 62B|PaLM 540B|Google Translate)\s+(\d+\.\d+)\s+(\d+\.\d+)\b/,
      );
      if (!m) continue;
      lexMap.set(m[1].trim(), [Number(m[2]), Number(m[3])]);
    }

    if (order.length !== 8 || zhMap.size !== 8 || lexMap.size !== 8) {
      throw new Error(`frmt: expected 8 models (pt=${order.length}, zh=${zhMap.size}, lex=${lexMap.size})`);
    }
    return order.map((model) => {
      const [ptBleu, ptBleurt] = ptMap.get(model)!;
      const [zhBleu, zhBleurt] = zhMap.get(model)!;
      const [ptLexicalAcc, zhLexicalAcc] = lexMap.get(model)!;
      return {
        model: guardSnapshot(model),
        score: round((ptBleurt + zhBleurt) / 2, 2),
        metrics: { ptBleurt, zhBleurt, ptBleu, zhBleu, ptLexicalAcc, zhLexicalAcc },
      };
    });
  },
} satisfies Leaderboard;
