// SwiLTra-Bench evaluates Swiss legal translation across laws and court headnotes.
// Table 2 reports seven translation models and Table 3 reports 14 frontier and reasoning models
// on the same averaged law and headnote evaluation suite across GEMBA-MQM, XCOMET, METEOR, and ChrF.
// GEMBA-MQM is the first metric column in both tables and serves as the headline score, with its bootstrap standard error
// kept in stderr and XCOMET, METEOR, and ChrF kept in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.725.pdf';

const board: Leaderboard = {
  benchmark: 'swiltra-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.725/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.725/.',
  headline: 'The paper reports no single composite score, so this is the GEMBA-MQM column, the first metric in Tables 2 and 3.',
  aliases: {
    'Llama-3.3-70B': 'llama-3-3-70b',
    'Llama-3.1-405B': 'llama-3-1-405b',
    'Claude-3.5-Haiku': 'claude-3-5-haiku',
  },
  stats: {
    xcomet: { name: 'XCOMET', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    chrf: { name: 'ChrF', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 3: Frontier models across different families')[0]?.split('\f').at(-1);
    if (!page || !page.includes('Table 2: Translation models') || !page.includes('Claude-3.5-Sonnet')) {
      throw new Error('Missing Tables 2 or 3 in SwiLTra-Bench paper');
    }

    const rightLines = page.split('\n').map((l) => (l.length > 55 ? l.slice(55) : '').trim());
    const t2Start = rightLines.findIndex((l) => l.startsWith('Model') && l.includes('GEMBA-MQM'));
    const t2End = rightLines.findIndex((l, i) => i > t2Start && l.startsWith('Table 2:'));
    const t3Start = rightLines.findIndex((l, i) => i > t2End && l.startsWith('Model') && l.includes('GEMBA-MQM'));
    if (t2Start < 0 || t2End < 0 || t3Start < 0) throw new Error('Could not locate Tables 2 and 3 headers in SwiLTra-Bench');

    const rows: LeaderboardRow[] = [];
    const inlineRe = /^([A-Za-z0-9.\-]+)\s+(?:N\/A|\d+B|large|small)\s+(\d+\.\d+)\s*±\s*(\d+\.\d+)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+$/;
    const pushRow = (rawModel: string, gemba: number, stderr: number, xcomet: number, meteor: number, chrf: number) => {
      let model = rawModel;
      if (model === 'Mistral-Large' || model === 'Mistral-Small') model = `${model} (snapshot unspecified)`;
      rows.push({ model, score: gemba, metrics: { stderr, xcomet, meteor, chrf } });
    };

    for (const line of rightLines.slice(t2Start + 1, t2End)) {
      const m = line.match(inlineRe);
      if (!m) continue;
      pushRow(m[1], Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
    }

    const t3Lines = rightLines.slice(t3Start + 1).filter(Boolean);
    for (let i = 0; i < t3Lines.length; i++) {
      const m = t3Lines[i].match(inlineRe);
      if (m) {
        pushRow(m[1], Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
        continue;
      }
      // Handle pdftotext y-offset pairs where two adjacent model rows split their 4 metric columns across 6 lines.
      const pairA = t3Lines[i].match(/^([A-Za-z0-9.\-]+)(?:\s+(?:large|small))?$/);
      const pairB = t3Lines[i + 1]?.match(/^([A-Za-z0-9.\-]+)(?:\s+(?:large|small))?$/);
      if (pairA && pairB && !/^(?:large|small)$/.test(pairA[1]) && !/^(?:large|small)$/.test(pairB[1])) {
        let j = i + 2;
        while (j < t3Lines.length && /^(?:large|small)$/.test(t3Lines[j])) j++;
        const g1 = t3Lines[j]?.match(/^(\d+\.\d+)\s*±\s*(\d+\.\d+)$/);
        const g2 = t3Lines[j + 1]?.match(/^(\d+\.\d+)\s*±\s*(\d+\.\d+)$/);
        const x1 = t3Lines[j + 2]?.match(/^(\d+\.\d+)\s*±\s*\d+\.\d+$/);
        const x2 = t3Lines[j + 3]?.match(/^(\d+\.\d+)\s*±\s*\d+\.\d+$/);
        const mc1 = t3Lines[j + 4]?.match(/^(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+$/);
        const mc2 = t3Lines[j + 5]?.match(/^(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+$/);
        if (!g1 || !g2 || !x1 || !x2 || !mc1 || !mc2) {
          throw new Error(`Failed parsing split pair in SwiLTra-Bench Table 3: ${pairA[1]}, ${pairB[1]}`);
        }
        pushRow(pairA[1], Number(g1[1]), Number(g1[2]), Number(x1[1]), Number(mc1[1]), Number(mc1[2]));
        pushRow(pairB[1], Number(g2[1]), Number(g2[2]), Number(x2[1]), Number(mc2[1]), Number(mc2[2]));
        i = j + 5;
      }
    }

    return checked(rows, 21);
  },
};

export default board;
