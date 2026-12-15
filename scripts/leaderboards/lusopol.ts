import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2074.pdf';

// Section 3 explicitly specifies "We test 16 instruct models".
const MODEL_MAP: Record<string, string> = {
  'AMALIA 9BDPO': 'AMALIA-9B-DPO',
  'AMALIA 9BSFT': 'AMALIA-9B-SFT',
  'Apertus 70B': 'Apertus-70B-Instruct-2509',
  'Apertus 8B': 'Apertus-8B-Instruct-2509',
  'EuroLLM 22B': 'EuroLLM-22B-Instruct',
  'EuroLLM 9B': 'EuroLLM-9B-Instruct',
  'Gervasio 8B': 'Gervasio-8B',
  'Salamandra 7B': 'Salamandra-7B-Instruct',
  'Llama3.1 8B': 'Llama-3.1-8B-Instruct',
  'Llama3.3 70B': 'Llama-3.3-70B-Instruct',
  'Qwen3.6 27B': 'Qwen3.6-27B',
  'Qwen3.6 35B A3B': 'Qwen3.6-35B-A3B',
  'Gemma4 26B A4B': 'Gemma 4 26B A4B',
  'Gemma4 31B': 'Gemma 4 31B',
  'Claude Sonnet 4.6': 'Claude Sonnet 4.6',
  'Gemini 3.1 Pro': 'Gemini 3.1 Pro',
};

const board: Leaderboard = {
  benchmark: 'lusopol',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2074/',
  feed: FEED,
  terms: 'Table 2 from the LusoPol Findings of EMNLP 2026 paper (2026.findings-emnlp.2074, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean LusoPol quality score Q (scale -1 to 2) across Synth English, Synth Portuguese, Eco English, and Eco Portuguese from Table 2, with mean hallucination and uninformative rates in stats.',
  parts: {
    synthEn: { name: 'Synth English', group: 'Set & Language', unit: 'score' },
    synthPt: { name: 'Synth Portuguese', group: 'Set & Language', unit: 'score' },
    ecoEn: { name: 'Eco English', group: 'Set & Language', unit: 'score' },
    ecoPt: { name: 'Eco Portuguese', group: 'Set & Language', unit: 'score' },
  },
  stats: {
    hallucRate: { name: 'Mean Hallucination Rate', unit: '%', better: 'lower' },
    uninfRate: { name: 'Mean Uninformative Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+H\s+U\s+Q\s+H\s+U\s+Q/, /Table 2:\s*Benchmark Results/, 4000);
    const rows: LeaderboardRow[] = [];

    const qRe = '([−-]?\\d+\\.\\d{2})\\d+\\.\\d';
    const dRe = '[+−-]\\d+\\.\\d{2}';
    const lineRe = new RegExp(
      `^\\s*([A-Za-z][A-Za-z0-9. ]+?)\\s{2,}(\\d+)\\s+(\\d+)\\s+${qRe}\\s+(\\d+)\\s+(\\d+)\\s+${qRe}\\s+${dRe}\\s+(\\d+)\\s+(\\d+)\\s+${qRe}\\s+(\\d+)\\s+(\\d+)\\s+${qRe}\\s+${dRe}\\s*$`,
    );

    const num = (s: string) => Number(s.replace(/−/g, '-'));

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(lineRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Average$/i.test(raw)) continue;
      const h1 = Number(m[2]), u1 = Number(m[3]), q1 = num(m[4]);
      const h2 = Number(m[5]), u2 = Number(m[6]), q2 = num(m[7]);
      const h3 = Number(m[8]), u3 = Number(m[9]), q3 = num(m[10]);
      const h4 = Number(m[11]), u4 = Number(m[12]), q4 = num(m[13]);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((q1 + q2 + q3 + q4) / 4, 3),
        metrics: {
          synthEn: q1,
          synthPt: q2,
          ecoEn: q3,
          ecoPt: q4,
          hallucRate: round((h1 + h2 + h3 + h4) / 4, 2),
          uninfRate: round((u1 + u2 + u3 + u4) / 4, 2),
        },
      });
    }

    if (rows.length < 16) throw new Error(`lusopol: expected 16 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
