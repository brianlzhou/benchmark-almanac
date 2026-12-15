// NTCIR-19 proceedings, #MEDNLP01, Task Overview. The organizers developed six languages and evaluated five.
// #MEDNLP02, NYCUNLP, Subtask 1, official five-language average after multilingual fine-tuning.
// #MEDNLP10, AITOK, formal five-language averages, confidence-weighted adjustment and English comparison.
// The unadjusted comparison is kept as secondary data. No averages are constructed from individual language results.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { text } from '../lib/html.ts';

const feed = "https://research.nii.ac.jp/ntcir/workshop/OnlineProceedings19/NTCIR/abstract_ntcir.html";

const board: Leaderboard = {
  benchmark: "ntcir-19-mednlp-call-triage",
  url: "https://research.nii.ac.jp/ntcir/workshop/OnlineProceedings19/NTCIR/abstract_ntcir.html#MEDNLP",
  feed,
  host: "NTCIR-19",
  static: 'paper',
  terms: "The National Institute of Informatics publishes the conference abstracts. The importer reads the two teams’ numerical results and run descriptions.",
  headline: "Mean macro F1 for triage classification across all five official evaluation languages. The teams report these averages directly. The organizers developed the data in six languages.",
  parts: {
    enF1: { name: "English macro F1", group: "Language" },
  },
  stats: {
    under: { name: "Mean under-triage rate", unit: "score", better: "lower", note: "Mean of the five published evaluation languages, on a scale of zero to one." },
    enUnder: { name: "English under-triage rate", unit: "score", better: "lower" },
    beforeF1: { name: "Mean macro F1 before prior adjustment", unit: "score", better: "higher" },
    beforeUnder: { name: "Mean under-triage rate before prior adjustment", unit: "score", better: "lower" },
    beforeEnF1: { name: "English macro F1 before prior adjustment", unit: "score", better: "higher" },
    beforeEnUnder: { name: "English under-triage rate before prior adjustment", unit: "score", better: "lower" },
  },
  harnesses: "system",
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const entries = new Map<string, string>();
    for (const m of html.matchAll(/<a name="MEDNLP(\d\d)">([\s\S]*?)<\/li>/g)) {
      if (entries.has(m[1])) throw Error('Duplicate MedNLP-CALL abstract');
      entries.set(m[1], text(m[2]));
    }
    const overview = entries.get('01') ?? '';
    const first = entries.get('02') ?? '';
    const second = entries.get('10') ?? '';
    if (entries.size !== 11 || !overview.includes('NTCIR-19 MedNLP-CALL') ||
        !overview.includes('dataset was developed in six languages, with evaluations conducted in five languages') ||
        !overview.includes('Triage Classification (TRC)')) throw Error('Changed MedNLP-CALL evaluation scope');
    const gemma = first.match(/Gemma-3-27B achieving an average macro-F1 score of (0\.\d+) across five languages on the official test set/);
    if (!first.startsWith('NYCUNLP at ') || !first.includes('jointly fine-tune an instruction-following large language model') ||
        !gemma) throw Error('Missing NYCUNLP multilingual triage result');
    const result = second.match(/In the formal run, this adjustment increased the average Macro F1 across the five languages from (0\.\d+) to (0\.\d+) and reduced the average under-triage rate from (0\.\d+) to (0\.\d+)/);
    const english = second.match(/for English, where Macro F1 increased from (0\.\d+) to (0\.\d+) and the under-triage rate decreased from (0\.\d+) to (0\.\d+)/);
    if (!second.startsWith('AITOK at ') || !second.includes('Japanese, English, German, Indonesian, and Filipino') ||
        !second.includes('gpt-oss:120b') || !second.includes('served by Ollama in a Google Colab runtime') ||
        !second.includes('queried ten times for each conversation') || !second.includes('confidence-weighted prior adjustment') ||
        !result || !english) throw Error('Missing AITOK formal triage results');
    const [beforeF1, score, beforeUnder, under] = result.slice(1).map(Number);
    const [beforeEnF1, enF1, beforeEnUnder, enUnder] = english.slice(1).map(Number);
    if (beforeF1 >= score || beforeUnder <= under || beforeEnF1 >= enF1 || beforeEnUnder <= enUnder) {
      throw Error('Inconsistent MedNLP-CALL comparisons');
    }
    // NYCUNLP fine-tuned the model. Do not credit its result to the original instruction checkpoint.
    return checkedRows([
      { model: 'NYCUNLP Gemma-3-27B', submitter: 'NYCUNLP', setting: 'Joint multilingual fine-tuning',
        link: feed + '#MEDNLP02', score: Number(gemma[1]) },
      { model: 'gpt-oss:120b', submitter: 'AITOK', harness: 'AITOK',
        setting: 'Ollama on Colab, 10 inferences per call, confidence-weighted prior adjustment',
        link: feed + '#MEDNLP10', score, metrics: { under, enF1, enUnder, beforeF1, beforeUnder, beforeEnF1, beforeEnUnder } },
    ], 2, 'NTCIR-19 MedNLP-CALL triage');
  },
};
export default board;
