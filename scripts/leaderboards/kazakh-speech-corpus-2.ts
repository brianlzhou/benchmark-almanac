// KSC2, Interspeech 2022, p. 1370, Table 2 (left column), Overall, WER Test. Section 4.1 gives the configuration.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://www.isca-archive.org/interspeech_2022/mussakhojayeva22_interspeech.pdf";

const board: Leaderboard = {
  benchmark: "kazakh-speech-corpus-2",
  url: feed,
  feed,
  static: 'paper',
  terms: "ISCA publishes the KSC2 paper by Mussakhojayeva, Khassanov and Varol. Only numerical evaluation results are extracted.",
  headline: "Word error rate on the complete KSC2 test set. The authors average the ten best checkpoints and decode with a character language model.",
  parts: {
    ksc: { name: "KSC", group: "Test word error", better: "lower" },
    kscCer: { name: "KSC", group: "Test character error", better: "lower" },
    kscValidWer: { name: "KSC", group: "Validation word error", better: "lower" },
    kscValidCer: { name: "KSC", group: "Validation character error", better: "lower" },
    news: { name: "Television news", group: "Test word error", better: "lower" },
    newsCer: { name: "Television news", group: "Test character error", better: "lower" },
    newsValidWer: { name: "Television news", group: "Validation word error", better: "lower" },
    newsValidCer: { name: "Television news", group: "Validation character error", better: "lower" },
    tv: { name: "Television programs", group: "Test word error", better: "lower" },
    tvCer: { name: "Television programs", group: "Test character error", better: "lower" },
    tvValidWer: { name: "Television programs", group: "Validation word error", better: "lower" },
    tvValidCer: { name: "Television programs", group: "Validation character error", better: "lower" },
    radio: { name: "Radio programs", group: "Test word error", better: "lower" },
    radioCer: { name: "Radio programs", group: "Test character error", better: "lower" },
    radioValidWer: { name: "Radio programs", group: "Validation word error", better: "lower" },
    radioValidCer: { name: "Radio programs", group: "Validation character error", better: "lower" },
    parliament: { name: "Parliament", group: "Test word error", better: "lower" },
    parliamentCer: { name: "Parliament", group: "Test character error", better: "lower" },
    parliamentValidWer: { name: "Parliament", group: "Validation word error", better: "lower" },
    parliamentValidCer: { name: "Parliament", group: "Validation character error", better: "lower" },
    podcasts: { name: "Podcasts", group: "Test word error", better: "lower" },
    podcastsCer: { name: "Podcasts", group: "Test character error", better: "lower" },
    podcastsValidWer: { name: "Podcasts", group: "Validation word error", better: "lower" },
    podcastsValidCer: { name: "Podcasts", group: "Validation character error", better: "lower" },
  },
  stats: {
    cer: { name: "Character error rate", unit: "%", better: "lower" },
    validCer: { name: "Validation character error rate", unit: "%", better: "lower" },
    validWer: { name: "Validation word error rate", unit: "%", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pdf = await pdfText(feed);
    const section = pdf.match(/Table 2: The CER and WER results([\s\S]+?)4\. +Speech Recognition Experiments/)?.[1];
    if (!section || !/CER \(%\)\s+WER \(%\)/.test(section) || !/Valid Test\s+Valid Test/.test(section)) {
      throw Error('Missing KSC2 error columns');
    }
    const labels = ['ksc','news','tv','radio','parliament','podcasts'];
    const metrics: Record<string,number> = {};
    // Table 3 (training-set ablations) shares the right side of this page.
    const matches = [...section.matchAll(/^[ \t]*(KSC|Television news|Television programs|Radio programs|Parliament|Podcasts|Overall)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/gm)];
    if (matches.map(r => r[1]).join('|') !== 'KSC|Television news|Television programs|Radio programs|Parliament|Podcasts|Overall') {
      throw Error('Unexpected KSC2 source order');
    }
    for (const [i,key] of labels.entries()) {
      const [validCer, cer, validWer, wer] = matches[i].slice(2).map(Number);
      metrics[key] = wer;
      metrics[key + 'Cer'] = cer;
      metrics[key + 'ValidWer'] = validWer;
      metrics[key + 'ValidCer'] = validCer;
    }
    const [validCer, cer, validWer, score] = matches[6].slice(2).map(Number);
    return checkedRows([{model: 'KSC2 streaming Transformer ASR', score,
      setting: 'ESPnet, 18 encoder and 6 decoder blocks, CTC weight 0.3, character LM',
      metrics: { ...metrics, validCer, cer, validWer } }], 1, 'KSC2');
  },
};
export default board;
