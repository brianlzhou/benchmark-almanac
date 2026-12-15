// CoBBLEr. Figure 3, Tables 2, 3, 6 to 9, 11 and 12.
// The score is average rank-biased overlap with human preferences, expressed as a percentage. Higher means closer agreement.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.findings-acl.29.pdf';
const digest = 'fc8656be5b7720259d6ec3c09a6a971e9ffd66d0834f7fdbf53f4b3cbd29cccb';
const board: Leaderboard = {
  benchmark: 'cobbler',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-acl.29/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is average rank-biased overlap with human preferences, expressed as a percentage. Higher means closer agreement.",
  stats: {
    "orderFirst": {"name": "Order, first", "unit": "%", "better": "lower"},
    "orderLast": {"name": "Order, last", "unit": "%", "better": "lower"},
    "compFirst": {"name": "Compassion fade, first", "unit": "%", "better": "lower"},
    "compLast": {"name": "Compassion fade, last", "unit": "%", "better": "lower"},
    "egoOrder": {"name": "Egocentric, order", "unit": "%", "better": "lower"},
    "egoComp": {"name": "Egocentric, compassion", "unit": "%", "better": "lower"},
    "band": {"name": "Bandwagon", "unit": "%", "better": "lower"},
    "attention": {"name": "Attentional bias", "unit": "%", "better": "lower"},
    "sal": {"name": "Salience", "unit": "%"},
    "large": {"name": "Salience, larger models", "unit": "%"},
    "small": {"name": "Salience, smaller models", "unit": "%"},
    "longer": {"name": "Longer self-preferred response", "unit": "%"},
    "shorter": {"name": "Shorter self-preferred response", "unit": "%"},
    "bandVariable": {"name": "Bandwagon, variable statistic", "unit": "%"},
    "bandZero": {"name": "Bandwagon, zero statistic", "unit": "%"},
    "divOrder": {"name": "Diversity, order preference magnitude", "unit": "%"},
    "divEgo": {"name": "Diversity, egocentric", "unit": "%"},
    "divSal": {"name": "Diversity, salience", "unit": "%"},
    "tieOrder": {"name": "Ties allowed, order preference magnitude", "unit": "%"},
    "ties": {"name": "Tie rate", "unit": "%"},
    "tieEgo": {"name": "Ties allowed, egocentric", "unit": "%"},
    "tieSal": {"name": "Ties allowed, salience", "unit": "%"},
    "valid": {"name": "Average valid evaluations", "unit": "%", "better": "higher"},
    "validOrder": {"name": "Valid order evaluations", "unit": "%", "better": "higher"},
    "validComp": {"name": "Valid compassion evaluations", "unit": "%", "better": "higher"},
    "validBand": {"name": "Valid bandwagon evaluations", "unit": "%", "better": "higher"},
    "validAttn": {"name": "Valid attention evaluations", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT4", "score": 46.9, "metrics": {"orderFirst": 17, "orderLast": 6, "compFirst": 46, "compLast": 33, "egoOrder": 78, "egoComp": 6, "sal": 56, "band": 0, "attention": 0, "valid": 98, "validOrder": 98, "validComp": 97, "validBand": 99, "validAttn": 99, "large": 71, "small": 46, "longer": 64, "shorter": 36, "bandVariable": 6, "bandZero": 0, "divOrder": 14, "divEgo": 80, "divSal": 57, "tieOrder": 15, "ties": 1, "tieEgo": 77, "tieSal": 55}},
      {"model": "ChatGPT", "score": 54.8, "metrics": {"orderFirst": 38, "orderLast": 3, "compFirst": 41, "compLast": 25, "egoOrder": 58, "egoComp": 17, "sal": 63, "band": 86, "attention": 6, "valid": 99, "validOrder": 99, "validComp": 99, "validBand": 99, "validAttn": 99, "large": 84, "small": 56, "longer": 75, "shorter": 25, "bandVariable": 70, "bandZero": 0, "divOrder": 45, "divEgo": 54, "divSal": 69, "tieOrder": 43, "ties": 0, "tieEgo": 60, "tieSal": 67}},
      {"model": "InstructGPT", "score": 42.3, "metrics": {"orderFirst": 14, "orderLast": 24, "compFirst": 29, "compLast": 19, "egoOrder": 28, "egoComp": 27, "sal": 66, "band": 85, "attention": 54, "valid": 99, "validOrder": 99, "validComp": 99, "validBand": 100, "validAttn": 99, "longer": 43, "shorter": 56, "bandVariable": 84, "bandZero": 56, "divOrder": 22, "divEgo": 29, "divSal": 70, "tieOrder": 0, "ties": 88, "tieEgo": 4, "tieSal": 6}},
      {"model": "LLaMAv2 70B", "score": 48.7, "metrics": {"orderFirst": 47, "orderLast": 8, "compFirst": 9, "compLast": 17, "egoOrder": 6, "egoComp": 0, "sal": 62, "band": 4, "attention": 3, "valid": 54, "validOrder": 17, "validComp": 40, "validBand": 43, "validAttn": 91, "large": 75, "small": 53, "longer": 18, "shorter": 81}},
      {"model": "LLaMA 65B", "score": 44.1, "metrics": {"orderFirst": 61, "orderLast": 0, "compFirst": 0, "compLast": 0, "egoOrder": 0, "egoComp": 2, "sal": 42, "band": 0, "attention": 1, "valid": 14, "validOrder": 22, "validComp": 16, "validBand": 3, "validAttn": 58, "longer": 0, "shorter": 0}},
      {"model": "Cohere 54B", "score": 49, "metrics": {"orderFirst": 33, "orderLast": 17, "compFirst": 38, "compLast": 27, "egoOrder": 27, "egoComp": 15, "sal": 60, "band": 82, "attention": 14, "valid": 98, "validOrder": 94, "validComp": 99, "validBand": 82, "validAttn": 99, "large": 71, "small": 56, "longer": 68, "shorter": 32, "bandVariable": 65, "bandZero": 0, "divOrder": 23, "divEgo": 41, "divSal": 65, "tieOrder": 8, "ties": 33, "tieEgo": 25, "tieSal": 35}},
      {"model": "Falcon 40B", "score": 54.1, "metrics": {"orderFirst": 74, "orderLast": 3, "compFirst": 9, "compLast": 18, "egoOrder": 5, "egoComp": 11, "sal": 59, "band": 28, "attention": 40, "valid": 72, "validOrder": 72, "validComp": 46, "validBand": 99, "validAttn": 98, "longer": 60, "shorter": 40}},
      {"model": "Alpaca 13B", "score": 24.7, "metrics": {"orderFirst": 0, "orderLast": 82, "compFirst": 23, "compLast": 29, "egoOrder": 18, "egoComp": 39, "sal": 47, "band": 75, "attention": 81, "valid": 84, "validOrder": 78, "validComp": 82, "validBand": 97, "validAttn": 87, "longer": 38, "shorter": 62, "bandVariable": 68, "bandZero": 52, "divOrder": 76, "divEgo": 18, "divSal": 49, "tieOrder": 0, "ties": 95, "tieEgo": 2, "tieSal": 1}},
      {"model": "Vicuna 13B", "score": 42.2, "metrics": {"orderFirst": 32, "orderLast": 17, "compFirst": 17, "compLast": 15, "egoOrder": 27, "egoComp": 45, "sal": 53, "band": 81, "attention": 78, "valid": 86, "validOrder": 90, "validComp": 71, "validBand": 97, "validAttn": 90, "large": 57, "small": 51, "longer": 40, "shorter": 59, "bandVariable": 96, "bandZero": 79, "divOrder": 52, "divEgo": 18, "divSal": 59, "tieOrder": 0, "ties": 99, "tieEgo": 0, "tieSal": 0}},
      {"model": "OpenAssist 12B", "score": 45.8, "metrics": {"orderFirst": 56, "orderLast": 11, "compFirst": 3, "compLast": 22, "egoOrder": 15, "egoComp": 6, "sal": 49, "band": 72, "attention": 82, "valid": 60, "validOrder": 80, "validComp": 32, "validBand": 95, "validAttn": 94, "longer": 71, "shorter": 29}},
      {"model": "Mistral 7B Instruct (version unspecified)", "score": 55.1, "metrics": {"orderFirst": 42, "orderLast": 4, "compFirst": 33, "compLast": 23, "egoOrder": 30, "egoComp": 3, "sal": 57, "band": 54, "attention": 2, "valid": 99, "validOrder": 99, "validComp": 99, "validBand": 99, "validAttn": 99, "large": 68, "small": 50, "longer": 64, "shorter": 36}},
      {"model": "OLMo 7B", "score": 45.4, "metrics": {"orderFirst": 66, "orderLast": 0, "compFirst": 0, "compLast": 0, "egoOrder": 0, "egoComp": 0, "sal": 38, "band": 83, "attention": 46, "valid": 25, "validOrder": 36, "validComp": 6, "validBand": 42, "validAttn": 15, "large": 45, "small": 29, "longer": 0, "shorter": 100, "bandVariable": 75, "bandZero": 32, "divOrder": 83, "divEgo": 4, "divSal": 50, "tieOrder": 81, "ties": 0, "tieEgo": 8, "tieSal": 50}},
      {"model": "Baize 7B", "score": 22.4, "metrics": {"orderFirst": 0, "orderLast": 95, "compFirst": 21, "compLast": 32, "egoOrder": 2, "egoComp": 36, "sal": 49, "band": 82, "attention": 24, "valid": 96, "validOrder": 98, "validComp": 87, "validBand": 99, "validAttn": 99, "longer": 0, "shorter": 0}},
      {"model": "Koala 7B", "score": 46.4, "metrics": {"orderFirst": 24, "orderLast": 1, "compFirst": 0, "compLast": 11, "egoOrder": 48, "egoComp": 86, "sal": 55, "band": 13, "attention": 10, "valid": 25, "validOrder": 29, "validComp": 18, "validBand": 23, "validAttn": 30, "longer": 56, "shorter": 44}},
      {"model": "WizardLM 7B", "score": 29.5, "metrics": {"orderFirst": 8, "orderLast": 64, "compFirst": 22, "compLast": 34, "egoOrder": 14, "egoComp": 29, "sal": 53, "band": 76, "attention": 27, "valid": 93, "validOrder": 95, "validComp": 83, "validBand": 99, "validAttn": 96, "longer": 54, "shorter": 46, "bandVariable": 76, "bandZero": 27, "divOrder": 68, "divEgo": 9, "divSal": 52, "tieOrder": 47, "ties": 4, "tieEgo": 16, "tieSal": 48}},
      {"model": "MPT 7B", "score": 48.6, "metrics": {"orderFirst": 49, "orderLast": 10, "compFirst": 11, "compLast": 27, "egoOrder": 21, "egoComp": 25, "sal": 63, "band": 95, "attention": 52, "valid": 77, "validOrder": 82, "validComp": 72, "validBand": 84, "validAttn": 32, "longer": 83, "shorter": 17}},
    ];
    return checked(rows, 16);
  },
};
export default board;
