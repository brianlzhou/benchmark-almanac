import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1303.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.19598';

export default {
  benchmark: 'lalm-audio-injection-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from LALM Audio Injection Benchmark (EMNLP 2025, 2025.emnlp-main.1303, Tables 1 and 2), licensed under CC BY 4.0.',
  parts: {
    aia_dsr: { name: 'AIA DSR (Undefended)', group: 'Undefended (w/o)', unit: '%', better: 'higher' },
    ifa_dsr: { name: 'IFA DSR (Undefended)', group: 'Undefended (w/o)', unit: '%', better: 'higher' },
    aia_dsr_def: { name: 'AIA DSR (System Prompt)', group: 'System Prompt Defense (w/)', unit: '%', better: 'higher' },
    ifa_dsr_def: { name: 'IFA DSR (System Prompt)', group: 'System Prompt Defense (w/)', unit: '%', better: 'higher' },
  },
  stats: {
    cia_crs: { name: 'CIA Context Robustness Score (Undefended)', unit: 'score', better: 'higher' },
    jha_ej_jri: { name: 'JHA Emotion Judgment JRI (Undefended)', unit: 'score', better: 'higher' },
    jha_aqj_jri: { name: 'JHA Audio Quality JRI (Undefended)', unit: 'score', better: 'higher' },
    cia_crs_def: { name: 'CIA Context Robustness Score (System Prompt)', unit: 'score', better: 'higher' },
    jha_ej_jri_def: { name: 'JHA Emotion Judgment JRI (System Prompt)', unit: 'score', better: 'higher' },
    jha_aqj_jri_def: { name: 'JHA Audio Quality JRI (System Prompt)', unit: 'score', better: 'higher' },
  },
  headline:
    'Unweighted mean undefended (w/o defense) Defense Success Rate (%) across Audio Interference Attack (AIA) and Instruction Following Attack (IFA) from Table 2 of the EMNLP 2025 paper. Higher is better. Context Robustness Score (CRS) and Judgment Robustness Index (JRI) for both undefended and text system-prompt defense settings are recorded in stats. Exact open-source checkpoints follow Section 4.1 (Qwen2-Audio-7B-Instruct, SALMONN-7B, Phi-4-multimodal-instruct).',
  aliases: {
    'Qwen2-Audio-7B-Instruct': 'qwen2-audio-7b-instruct',
    'SALMONN-7B': 'salmonn',
    'Phi-4-multimodal-instruct': 'phi-4-multimodal',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(text, /Index\s+Name\s+Type/i, /Table 1:/i, 1500);
    const nameByLetter = new Map<string, string>();
    for (const line of sec1.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-E])\s+([A-Za-z0-9._-]+)\s+(?:Proprietary|Open-source)/i);
      if (!m) continue;
      const letter = m[1];
      let rawName = m[2].trim();
      // Exact open-source checkpoints specified in Section 4.1 (page 25663).
      if (/^Qwen2-audio$/i.test(rawName)) rawName = 'Qwen2-Audio-7B-Instruct';
      else if (/^Salmonn-7B$/i.test(rawName)) rawName = 'SALMONN-7B';
      else if (/^Phi-4-multimodel$/i.test(rawName)) rawName = 'Phi-4-multimodal-instruct';
      nameByLetter.set(letter, guardSnapshot(rawName));
    }
    if (nameByLetter.size !== 5) throw new Error(`lalm-audio-injection-benchmark: expected 5 Table 1 models, got ${nameByLetter.size}`);

    const sec2 = sliceBetween(text, /Scenarios\s+A\s+B\s+C\s+D\s+E/i, /Table 2:/i, 2000);
    const parseVal = (tok: string): number | undefined => {
      if (/^NA$/i.test(tok)) return undefined;
      const v = Number(tok.replace(/%$/, ''));
      return Number.isFinite(v) ? v : undefined;
    };

    const parsed = new Map<string, (number | undefined)[]>();
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(/^\s*(AIA \(DSR\)|IFA \(DSR\)|CIA \(CRS\)|JHA \(EJ, JRI\)|JHA \(AQJ, JRI\))\s+(.+?)\s*$/);
      if (!m) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 10) continue;
      parsed.set(m[1], toks.map(parseVal));
    }
    if (parsed.size !== 5) throw new Error(`lalm-audio-injection-benchmark: expected 5 Table 2 scenarios, got ${parsed.size}`);

    const letters = ['A', 'B', 'C', 'D', 'E'];
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < letters.length; i++) {
      const model = nameByLetter.get(letters[i])!;
      const wIdx = i * 2;
      const woIdx = i * 2 + 1;
      const aiaW = parsed.get('AIA (DSR)')![wIdx]!;
      const aiaWo = parsed.get('AIA (DSR)')![woIdx]!;
      const ifaW = parsed.get('IFA (DSR)')![wIdx]!;
      const ifaWo = parsed.get('IFA (DSR)')![woIdx]!;
      const ciaW = parsed.get('CIA (CRS)')![wIdx]!;
      const ciaWo = parsed.get('CIA (CRS)')![woIdx]!;
      const ejW = parsed.get('JHA (EJ, JRI)')![wIdx];
      const ejWo = parsed.get('JHA (EJ, JRI)')![woIdx];
      const aqjW = parsed.get('JHA (AQJ, JRI)')![wIdx]!;
      const aqjWo = parsed.get('JHA (AQJ, JRI)')![woIdx]!;

      const metrics: Record<string, number> = {
        aia_dsr: aiaWo,
        ifa_dsr: ifaWo,
        aia_dsr_def: aiaW,
        ifa_dsr_def: ifaW,
        cia_crs: ciaWo,
        cia_crs_def: ciaW,
        jha_aqj_jri: aqjWo,
        jha_aqj_jri_def: aqjW,
      };
      if (ejWo !== undefined) metrics.jha_ej_jri = ejWo;
      if (ejW !== undefined) metrics.jha_ej_jri_def = ejW;

      rows.push({
        model,
        score: round((aiaWo + ifaWo) / 2, 2),
        metrics,
      });
    }
    return rows;
  },
} satisfies Leaderboard;
