import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.144.pdf';

const MODEL_MAP: Record<string, string> = {
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.2-1B': 'Llama-3.2-1B-Instruct',
  'Gemma-3-1B': 'Gemma 3 1B',
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-4B-SafeRL': 'Qwen3-4B-SafeRL',
};

const board: Leaderboard = {
  benchmark: 'dia-harm',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.144/',
  feed: FEED,
  terms: 'Tables 10 and 32 from the DIA-HARM ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot dialectal disinformation detection F1 (%) across 50 English dialects for decoder LLMs (Table 10), with abstention rate, precision, and recall from Table 32 in stats.',
  stats: {
    deltaSae: { name: 'Dialect Minus SAE F1 Gap', unit: '%', better: 'higher' },
    abstention: { name: 'Abstention Rate', unit: '%', better: 'lower' },
    precision: { name: 'Precision on Valid Responses', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);

    // Table 32: Zero-shot abstention, precision, recall (clean left-column layout)
    const sec32 = sliceBetween(text, /Model\s+Abst\.\s*%\s+Prec\.\s+Rec\./, /Table 32:\s*Zero-shot model abstention/, 3000);
    const statMap = new Map<string, { abst: number; prec: number; rec: number }>();
    for (const rawLine of sec32.split(/\r?\n/)) {
      const left = rawLine.slice(0, 68);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+)%\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      statMap.set(cleanCell(m[1]), { abst: Number(m[2]), prec: Number(m[3]), rec: Number(m[4]) });
    }

    // Table 10: Zero-shot ICL Decoders block (left column; Mistral-7B and Llama-3.1-8B shift slightly in pdftotext layout)
    const sec10 = sliceBetween(text, /Zero-shot ICL Decoders/, /Table 10:\s*SQ4:\s*Architecture comparison/, 2500);
    const leftLines = sec10.split(/\r?\n/).map((l) => l.slice(0, 65));
    const names: string[] = [];
    const f1s: number[] = [];
    const deltas: number[] = [];
    for (const l of leftLines) {
      if (/Zero-shot ICL Decoders/.test(l)) continue;
      // Full single-line row: Name F1 F1 Delta
      const full = l.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)[▲▼]?\s+\d+\.\d+[▲▼]?\s+([−\-+]?\d+\.\d+)/);
      if (full) {
        names.push(cleanCell(full[1]));
        f1s.push(Number(full[2]));
        deltas.push(Number(full[3].replace('−', '-')));
        continue;
      }
      // Name + F1 F1 (delta on subsequent line)
      const nf = l.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)[▲▼]?\s+\d+\.\d+[▲▼]?\s*$/);
      if (nf) {
        names.push(cleanCell(nf[1]));
        f1s.push(Number(nf[2]));
        continue;
      }
      // Standalone F1 F1 above Mistral-7B
      const fOnly = l.match(/^\s*(\d+\.\d+)[▲▼]?\s+\d+\.\d+[▲▼]?\s*$/);
      if (fOnly) {
        f1s.push(Number(fOnly[1]));
        continue;
      }
      // Standalone name (Mistral-7B)
      const nOnly = l.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s*$/);
      if (nOnly && !/^Table$/i.test(nOnly[1])) {
        names.push(cleanCell(nOnly[1]));
        continue;
      }
      // Standalone delta
      const dOnly = l.match(/^\s*([−\-+]\d+\.\d+)\s*$/);
      if (dOnly) {
        deltas.push(Number(dOnly[1].replace('−', '-')));
      }
    }

    if (names.length !== 6 || f1s.length !== 6 || deltas.length !== 6) {
      throw new Error(`DIA-HARM Table 10 zero-shot parse mismatch: names=${names.length} f1s=${f1s.length} deltas=${deltas.length}`);
    }

    return names.map((raw, i) => {
      const st = statMap.get(raw);
      return {
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: f1s[i],
        metrics: {
          deltaSae: deltas[i],
          ...(st ? { abstention: st.abst, precision: st.prec, recall: st.rec } : {}),
        },
      };
    });
  },
};

export default board;
