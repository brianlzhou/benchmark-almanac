import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.309.pdf';

function mapModel(raw: string): string {
  if (/^Claude-Sonnet-3\.5-1022$/i.test(raw)) return 'Claude-Sonnet-3.5-1022';
  // Section 3.2 specifies Gemini-2.0-Flash-Thinking (1219), a Dec 2024 preview not in catalog.
  if (/^gemini-2\.0-flash-thinking$/i.test(raw)) return 'Gemini 2.0 Flash Thinking (1219)';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'cipherbank',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.309/',
  feed: FEED,
  terms: 'Table 2 from the CipherBank Findings of ACL 2025 paper (2025.findings-acl.309, ACL Anthology, CC BY 4.0).',
  aliases: {
    'Claude-Sonnet-3.5-1022': 'claude-3-5-sonnet-october-2024',
  },
  parts: {
    rot: { name: 'Rot13', group: 'Cipher' },
    atbash: { name: 'Atbash', group: 'Cipher' },
    polybius: { name: 'Polybius', group: 'Cipher' },
    vigenere: { name: 'Vigenere', group: 'Cipher' },
    reverse: { name: 'Reverse', group: 'Cipher' },
    swapPairs: { name: 'SwapPairs', group: 'Cipher' },
    dualAvgCode: { name: 'DualAvgCode', group: 'Cipher' },
    parityShift: { name: 'ParityShift', group: 'Cipher' },
    wordShift: { name: 'WordShift', group: 'Cipher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*3-shot scores \(%\) of LLMs across three major encryption paradigms/, /Nevertheless, both still lag behind/i, 6000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const [rot, atbash, polybius, vigenere, reverse, swapPairs, dualAvgCode, parityShift, wordShift, avg] = r.nums;
      rows.push({
        model: mapModel(r.label),
        setting: '3-shot',
        score: round(avg, 2),
        metrics: {
          rot: round(rot, 2),
          atbash: round(atbash, 2),
          polybius: round(polybius, 2),
          vigenere: round(vigenere, 2),
          reverse: round(reverse, 2),
          swapPairs: round(swapPairs, 2),
          dualAvgCode: round(dualAvgCode, 2),
          parityShift: round(parityShift, 2),
          wordShift: round(wordShift, 2),
        },
      });
    }
    if (rows.length !== 16) throw new Error(`cipherbank: expected 16 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
