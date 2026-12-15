import { pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.findings-acl.888.pdf';
const PAPER_URL = 'https://aclanthology.org/2023.findings-acl.888/';

export default {
  benchmark: 'check-covid',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Check-COVID (ACL Anthology 2023.findings-acl.888, Table 5), licensed under CC BY 4.0.',
  parts: {
    vespaComposedF1: { name: 'Vespa Composed Macro F1', group: 'Vespa Retrieval', unit: '%', better: 'higher' },
    vespaExtractedF1: { name: 'Vespa Extracted Macro F1', group: 'Vespa Retrieval', unit: '%', better: 'higher' },
    oracleComposedF1: { name: 'Oracle Composed Macro F1', group: 'Oracle Abstract', unit: '%', better: 'higher' },
    oracleExtractedF1: { name: 'Oracle Extracted Macro F1', group: 'Oracle Abstract', unit: '%', better: 'higher' },
  },
  headline:
    'Mean end-to-end fact-checking pipeline Macro F1 (%) averaged across Composed and Extracted test sets under Vespa retrieval in the Ignore NOTENOUGHINFO section of Table 5 of the Check-COVID paper (Findings of ACL 2023), with per-split Vespa and Oracle retrieval Macro F1 in parts. Higher is better. Allow NOTENOUGHINFO rows are excluded so GPT-3.5 (text-davinci-003, evaluated via in-context learning in Section 6.4) and supervised RoBERTa-Large pipeline baselines share the same label regime.',
  aliases: {
    'GPT-3.5 (text-davinci-003)': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Train\s*\/\s*Dev\s+Test\s+REFUTE\s+SUPPORT/i, /Table 5:\s*Full fact-checking pipeline/i, 3500);

    type Entry = { oracle: number; vespa: number };
    const ignoreSplit: Record<'composed' | 'extracted', Entry | undefined> = { composed: undefined, extracted: undefined };
    const ignoreBoth: Record<'composed' | 'extracted', Entry | undefined> = { composed: undefined, extracted: undefined };
    const gpt35: Record<'composed' | 'extracted', Entry | undefined> = { composed: undefined, extracted: undefined };

    let inIgnore = false;
    const numsRe = /(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;

    const lines = sec.split(/\r?\n/);
    let seenIgnoreComp = 0;
    let seenGpt = 0;

    for (const line of lines) {
      if (/\*\s*Ignore NOTENOUGHINFO/i.test(line)) {
        inIgnore = true;
        continue;
      }
      if (!inIgnore) continue;
      const m = line.match(numsRe);
      if (!m) continue;
      const entry: Entry = { oracle: Number(m[3]), vespa: Number(m[6]) };
      const prefix = line.slice(0, m.index).trim();

      if (/^Composed\b/i.test(prefix) && seenGpt === 0 && !ignoreSplit.composed) {
        ignoreSplit.composed = entry;
        seenIgnoreComp++;
      } else if (/^Extracted\b/i.test(prefix) && seenGpt === 0 && !ignoreSplit.extracted) {
        ignoreSplit.extracted = entry;
        seenIgnoreComp++;
      } else if (/^Comp\s*\+\s*Extr\b/i.test(prefix)) {
        if (seenIgnoreComp <= 1) ignoreBoth.composed = entry;
        else ignoreBoth.extracted = entry;
      } else if (/Composed/i.test(prefix) && ignoreBoth.extracted) {
        gpt35.composed = entry;
        seenGpt++;
      } else if (/Extracted/i.test(prefix) && seenGpt >= 1) {
        gpt35.extracted = entry;
        seenGpt++;
      }
    }

    const buildRow = (model: string, pair: Record<'composed' | 'extracted', Entry | undefined>): LeaderboardRow => {
      if (!pair.composed || !pair.extracted) {
        throw new Error(`check-covid: missing Composed or Extracted scores for ${model}`);
      }
      return {
        model,
        score: round((pair.composed.vespa + pair.extracted.vespa) / 2, 2),
        metrics: {
          vespaComposedF1: pair.composed.vespa,
          vespaExtractedF1: pair.extracted.vespa,
          oracleComposedF1: pair.composed.oracle,
          oracleExtractedF1: pair.extracted.oracle,
        },
      };
    };

    return [
      buildRow('GPT-3.5 (text-davinci-003)', gpt35),
      buildRow('RoBERTa-Large+Check-COVID-InDomain', ignoreSplit),
      buildRow('RoBERTa-Large+Check-COVID-Joint', ignoreBoth),
    ];
  },
} satisfies Leaderboard;
