import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.173.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.acl-long.173/';

const MODEL_TOKEN = /^(GPT4|Claude2|GPT3\.5|LLaMA2-70B|BLOOM-176B|Falcon-180B|Vicuna-33B|LLaMA2-7B|Vicuna-7B|BLOOM-7B|Falcon-7B)$/;

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (s === 'GPT4') return guardSnapshot('GPT-4');
  if (s === 'GPT3.5') return guardSnapshot('GPT-3.5-Turbo');
  if (s === 'Claude2') return 'Claude 2';
  if (s === 'BLOOM-7B') return 'BLOOM-7B1';
  if (s === 'LLaMA2-70B') return 'Llama-2-70B (variant unspecified)';
  if (s === 'LLaMA2-7B') return 'Llama-2-7B (variant unspecified)';
  if (s === 'Vicuna-33B') return 'Vicuna-33B (version unspecified)';
  if (s === 'Vicuna-7B') return 'Vicuna-7B (version unspecified)';
  return s;
}

export default {
  benchmark: 'dr-academy',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Dr.Academy (ACL Anthology 2024.acl-long.173, Table 6), licensed under CC BY 4.0.',
  parts: {
    general: { name: 'General Domain', group: 'Domain', unit: 'score', better: 'higher' },
    monHumanities: { name: 'Monodisciplinary Humanities', group: 'Domain', unit: 'score', better: 'higher' },
    monScience: { name: 'Monodisciplinary Science', group: 'Domain', unit: 'score', better: 'higher' },
    monOverall: { name: 'Monodisciplinary Overall', group: 'Domain', unit: 'score', better: 'higher' },
    interdisciplinary: { name: 'Interdisciplinary Domain', group: 'Domain', unit: 'score', better: 'higher' },
  },
  headline:
    'Comprehensive educational question-generation score (Com) across General, Monodisciplinary (Humanities and Science), and Interdisciplinary domains from Table 6 of the Dr.Academy paper (ACL 2024), with per-domain scores in parts. Higher is better. Undated GPT-4 and GPT-3.5 are guarded, and Llama 2 and Vicuna checkpoints without variant or minor versions remain unmatched.',
  aliases: {
    'Claude 2': 'claude-2',
    'BLOOM-176B': 'bloom-176b',
    'BLOOM-7B1': 'bloom-7b1',
    'Falcon-180B': 'falcon-180b',
    'Falcon-7B': 'falcon-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /\bS\s+R\s+S\s+R\s+S\s+R\s+S\s+R\s+S\s+R\s+S\s+R\b/, /Table 6:\s*Score and rank/i, 8000);

    // Extract only the right-hand Table 6 column from the two-column page layout
    const rightLines = sec
      .split(/\r?\n/)
      .map((l) => (l.length > 90 ? l.slice(90).trim() : ''))
      .filter(Boolean);

    const rows: LeaderboardRow[] = [];
    const singleRe =
      /^(GPT4|Claude2|GPT3\.5|LLaMA2-70B|BLOOM-176B|Falcon-180B|Vicuna-33B|LLaMA2-7B|Vicuna-7B|BLOOM-7B|Falcon-7B)\s+(\d+\.\d+)\s+\d+\s+(\d+\.\d+)\s+\d+\s+(\d+\.\d+)\s+\d+\s+(\d+\.\d+)\s+\d+\s+(\d+\.\d+)\s+\d+\s+(\d+\.\d+)\s+\d+$/;

    let i = 0;
    while (i < rightLines.length) {
      const line = rightLines[i];
      const sm = line.match(singleRe);
      if (sm) {
        rows.push({
          model: mapModel(sm[1]),
          score: Number(sm[7]),
          metrics: {
            general: Number(sm[2]),
            monHumanities: Number(sm[3]),
            monScience: Number(sm[4]),
            monOverall: Number(sm[5]),
            interdisciplinary: Number(sm[6]),
          },
        });
        i++;
        continue;
      }

      // Paired stacked rows (Claude2/GPT3.5 and LLaMA2-70B/BLOOM-176B)
      if (MODEL_TOKEN.test(line) && i + 1 < rightLines.length && MODEL_TOKEN.test(rightLines[i + 1])) {
        const m1 = line;
        const m2 = rightLines[i + 1];
        i += 2;
        const floats: number[] = [];
        while (i < rightLines.length && floats.length < 12) {
          if (singleRe.test(rightLines[i]) || MODEL_TOKEN.test(rightLines[i])) break;
          for (const fm of rightLines[i].matchAll(/\d+\.\d+/g)) {
            floats.push(Number(fm[0]));
          }
          i++;
        }
        if (floats.length !== 12) {
          throw new Error(`dr-academy: expected 12 stacked scores for ${m1}/${m2}, got ${floats.length}`);
        }
        rows.push(
          {
            model: mapModel(m1),
            score: floats[10],
            metrics: {
              general: floats[0],
              monHumanities: floats[2],
              monScience: floats[4],
              monOverall: floats[6],
              interdisciplinary: floats[8],
            },
          },
          {
            model: mapModel(m2),
            score: floats[11],
            metrics: {
              general: floats[1],
              monHumanities: floats[3],
              monScience: floats[5],
              monOverall: floats[7],
              interdisciplinary: floats[9],
            },
          },
        );
        continue;
      }
      i++;
    }

    if (rows.length !== 11) {
      throw new Error(`dr-academy: expected 11 models in Table 6, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
