// HalOmi. Appendix C Figure 9 and Figures 5 and 7.
// The score is the overall mean percentage of correctly ranked sentence pairs for joint hallucination and omission detection, using the worse pathology on each translation.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.emnlp-main.42.pdf';
const digest = 'a2c17a688b429d9853a0ecc7528dffa7248c5e72d255fa8b8945e8d361698edc';
const board: Leaderboard = {
  benchmark: 'halomi',
  static: 'paper',
  url: 'https://aclanthology.org/2023.emnlp-main.42/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the overall mean percentage of correctly ranked sentence pairs for joint hallucination and omission detection, using the worse pathology on each translation.",
  parts: {
    "m0r0": {"name": "English to Arabic", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r1": {"name": "Arabic to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r2": {"name": "English to Russian", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r3": {"name": "Russian to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r4": {"name": "English to Spanish", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r5": {"name": "Spanish to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r6": {"name": "English to German", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r7": {"name": "German to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r8": {"name": "English to Chinese", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r9": {"name": "Chinese to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r10": {"name": "High resource mean", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r11": {"name": "English to Kashmir", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r12": {"name": "Kashmir to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r13": {"name": "English to Yoruba", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r14": {"name": "Yoruba to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r15": {"name": "English to Manipuri", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r16": {"name": "Manipuri to English", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r17": {"name": "Low resource mean", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r18": {"name": "Yoruba to Spanish", "unit": "%", "better": "higher", "group": "Joint"},
    "m0r19": {"name": "Spanish to Yoruba", "unit": "%", "better": "higher", "group": "Joint"},
    "m1r0": {"name": "English to Arabic", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r1": {"name": "Arabic to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r2": {"name": "English to Russian", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r3": {"name": "Russian to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r4": {"name": "English to Spanish", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r5": {"name": "Spanish to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r6": {"name": "English to German", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r7": {"name": "German to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r8": {"name": "English to Chinese", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r9": {"name": "Chinese to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r10": {"name": "High resource mean", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r11": {"name": "English to Kashmir", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r12": {"name": "Kashmir to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r13": {"name": "English to Yoruba", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r14": {"name": "Yoruba to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r15": {"name": "English to Manipuri", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r16": {"name": "Manipuri to English", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r17": {"name": "Low resource mean", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r18": {"name": "Yoruba to Spanish", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m1r19": {"name": "Spanish to Yoruba", "unit": "%", "better": "higher", "group": "Hallucinations"},
    "m2r0": {"name": "English to Arabic", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r1": {"name": "Arabic to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r2": {"name": "English to Russian", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r3": {"name": "Russian to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r4": {"name": "English to Spanish", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r5": {"name": "Spanish to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r6": {"name": "English to German", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r7": {"name": "German to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r8": {"name": "English to Chinese", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r9": {"name": "Chinese to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r10": {"name": "High resource mean", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r11": {"name": "English to Kashmir", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r12": {"name": "Kashmir to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r13": {"name": "English to Yoruba", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r14": {"name": "Yoruba to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r15": {"name": "English to Manipuri", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r16": {"name": "Manipuri to English", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r17": {"name": "Low resource mean", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r18": {"name": "Yoruba to Spanish", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
    "m2r19": {"name": "Spanish to Yoruba", "unit": "%", "better": "higher", "group": "Omissions without hallucinations"},
  },
  stats: {
    "m1r20": {"name": "Hallucinations", "unit": "%", "better": "higher"},
    "m2r20": {"name": "Omissions without hallucinations", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Seq-Logprob", "score": 67, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 71, "m0r1": 75, "m0r2": 58, "m0r3": 63, "m0r4": 72, "m0r5": 76, "m0r6": 67, "m0r7": 64, "m0r8": 59, "m0r9": 84, "m0r10": 69, "m0r11": 67, "m0r12": 66, "m0r13": 58, "m0r14": 74, "m0r15": 56, "m0r16": 81, "m0r17": 67, "m0r18": 61, "m0r19": 66, "m1r0": 89, "m1r1": 83, "m1r2": 95, "m1r3": 86, "m1r4": 87, "m1r5": 92, "m1r6": 85, "m1r7": 90, "m1r8": 88, "m1r9": 89, "m1r10": 88, "m1r11": 68, "m1r12": 59, "m1r13": 68, "m1r14": 70, "m1r15": 77, "m1r16": 78, "m1r17": 70, "m1r18": 60, "m1r19": 61, "m1r20": 79, "m2r0": 63, "m2r1": 57, "m2r2": 53, "m2r3": 59, "m2r4": 39, "m2r5": 61, "m2r6": 50, "m2r7": 48, "m2r8": 60, "m2r9": 73, "m2r10": 56, "m2r11": 50, "m2r12": 36, "m2r13": 45, "m2r14": 42, "m2r15": 77, "m2r16": 68, "m2r17": 53, "m2r18": 62, "m2r19": 68, "m2r20": 56}},
      {"model": "ALTI", "score": 64, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 55, "m0r1": 68, "m0r2": 54, "m0r3": 54, "m0r4": 64, "m0r5": 69, "m0r6": 58, "m0r7": 66, "m0r8": 52, "m0r9": 78, "m0r10": 62, "m0r11": 70, "m0r12": 60, "m0r13": 69, "m0r14": 66, "m0r15": 65, "m0r16": 74, "m0r17": 67, "m0r18": 63, "m0r19": 62, "m1r0": 78, "m1r1": 75, "m1r2": 36, "m1r3": 76, "m1r4": 85, "m1r5": 89, "m1r6": 97, "m1r7": 80, "m1r8": 82, "m1r9": 88, "m1r10": 79, "m1r11": 71, "m1r12": 67, "m1r13": 81, "m1r14": 64, "m1r15": 74, "m1r16": 72, "m1r17": 72, "m1r18": 65, "m1r19": 66, "m1r20": 75, "m2r0": 44, "m2r1": 49, "m2r2": 56, "m2r3": 52, "m2r4": 31, "m2r5": 50, "m2r6": 46, "m2r7": 38, "m2r8": 51, "m2r9": 61, "m2r10": 48, "m2r11": 52, "m2r12": 50, "m2r13": 52, "m2r14": 33, "m2r15": 50, "m2r16": 60, "m2r17": 50, "m2r18": 47, "m2r19": 50, "m2r20": 48}},
      {"model": "ALTI T", "score": 68, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 70, "m0r1": 64, "m0r2": 74, "m0r3": 74, "m0r4": 73, "m0r5": 61, "m0r6": 80, "m0r7": 74, "m0r8": 84, "m0r9": 72, "m0r10": 72, "m0r11": 77, "m0r12": 53, "m0r13": 64, "m0r14": 61, "m0r15": 68, "m0r16": 63, "m0r17": 65, "m0r18": 54, "m0r19": 63, "m1r0": 54, "m1r1": 72, "m1r2": 37, "m1r3": 56, "m1r4": 69, "m1r5": 67, "m1r6": 69, "m1r7": 59, "m1r8": 47, "m1r9": 65, "m1r10": 59, "m1r11": 74, "m1r12": 65, "m1r13": 49, "m1r14": 49, "m1r15": 59, "m1r16": 54, "m1r17": 58, "m1r18": 47, "m1r19": 52, "m1r20": 58, "m2r0": 76, "m2r1": 82, "m2r2": 79, "m2r3": 86, "m2r4": 89, "m2r5": 59, "m2r6": 77, "m2r7": 82, "m2r8": 73, "m2r9": 77, "m2r10": 78, "m2r11": 90, "m2r12": 64, "m2r13": 80, "m2r14": 68, "m2r15": 70, "m2r16": 65, "m2r17": 73, "m2r18": 85, "m2r19": 83, "m2r20": 77}},
      {"model": "Attn-OT", "score": 62, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 56, "m0r1": 54, "m0r2": 74, "m0r3": 76, "m0r4": 67, "m0r5": 64, "m0r6": 66, "m0r7": 67, "m0r8": 79, "m0r9": 53, "m0r10": 65, "m0r11": 57, "m0r12": 59, "m0r13": 64, "m0r14": 49, "m0r15": 68, "m0r16": 67, "m0r17": 61, "m0r18": 48, "m0r19": 57, "m1r0": 36, "m1r1": 51, "m1r2": 61, "m1r3": 55, "m1r4": 59, "m1r5": 37, "m1r6": 55, "m1r7": 65, "m1r8": 60, "m1r9": 46, "m1r10": 52, "m1r11": 54, "m1r12": 65, "m1r13": 54, "m1r14": 57, "m1r15": 65, "m1r16": 43, "m1r17": 56, "m1r18": 44, "m1r19": 55, "m1r20": 53, "m2r0": 64, "m2r1": 72, "m2r2": 75, "m2r3": 76, "m2r4": 89, "m2r5": 66, "m2r6": 74, "m2r7": 83, "m2r8": 67, "m2r9": 64, "m2r10": 73, "m2r11": 81, "m2r12": 63, "m2r13": 73, "m2r14": 63, "m2r15": 72, "m2r16": 55, "m2r17": 68, "m2r18": 69, "m2r19": 60, "m2r20": 70}},
      {"model": "COMET-QE", "score": 66, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 69, "m0r1": 78, "m0r2": 58, "m0r3": 73, "m0r4": 67, "m0r5": 73, "m0r6": 70, "m0r7": 68, "m0r8": 74, "m0r9": 81, "m0r10": 71, "m0r11": 67, "m0r12": 57, "m0r13": 55, "m0r14": 58, "m0r15": 70, "m0r16": 71, "m0r17": 63, "m0r18": 51, "m0r19": 53, "m1r0": 84, "m1r1": 80, "m1r2": 99, "m1r3": 78, "m1r4": 85, "m1r5": 86, "m1r6": 88, "m1r7": 92, "m1r8": 84, "m1r9": 89, "m1r10": 86, "m1r11": 64, "m1r12": 69, "m1r13": 57, "m1r14": 58, "m1r15": 68, "m1r16": 58, "m1r17": 62, "m1r18": 54, "m1r19": 55, "m1r20": 75, "m2r0": 61, "m2r1": 63, "m2r2": 53, "m2r3": 57, "m2r4": 65, "m2r5": 69, "m2r6": 54, "m2r7": 62, "m2r8": 57, "m2r9": 66, "m2r10": 61, "m2r11": 80, "m2r12": 61, "m2r13": 51, "m2r14": 51, "m2r15": 59, "m2r16": 57, "m2r17": 60, "m2r18": 40, "m2r19": 51, "m2r20": 59}},
      {"model": "LaBSE", "score": 75, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 82, "m0r1": 83, "m0r2": 86, "m0r3": 80, "m0r4": 81, "m0r5": 81, "m0r6": 86, "m0r7": 79, "m0r8": 89, "m0r9": 84, "m0r10": 83, "m0r11": 77, "m0r12": 57, "m0r13": 82, "m0r14": 67, "m0r15": 58, "m0r16": 60, "m0r17": 67, "m0r18": 58, "m0r19": 69, "m1r0": 84, "m1r1": 88, "m1r2": 86, "m1r3": 83, "m1r4": 88, "m1r5": 94, "m1r6": 97, "m1r7": 95, "m1r8": 86, "m1r9": 88, "m1r10": 89, "m1r11": 76, "m1r12": 58, "m1r13": 80, "m1r14": 57, "m1r15": 56, "m1r16": 66, "m1r17": 66, "m1r18": 56, "m1r19": 66, "m1r20": 78, "m2r0": 79, "m2r1": 83, "m2r2": 85, "m2r3": 76, "m2r4": 86, "m2r5": 73, "m2r6": 66, "m2r7": 70, "m2r8": 69, "m2r9": 75, "m2r10": 76, "m2r11": 76, "m2r12": 59, "m2r13": 82, "m2r14": 52, "m2r15": 65, "m2r16": 66, "m2r17": 67, "m2r18": 62, "m2r19": 69, "m2r20": 72}},
      {"model": "LASER3", "score": 71, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 81, "m0r1": 74, "m0r2": 75, "m0r3": 73, "m0r4": 80, "m0r5": 78, "m0r6": 70, "m0r7": 70, "m0r8": 74, "m0r9": 80, "m0r10": 76, "m0r11": 69, "m0r12": 57, "m0r13": 73, "m0r14": 74, "m0r15": 58, "m0r16": 57, "m0r17": 65, "m0r18": 63, "m0r19": 70, "m1r0": 89, "m1r1": 83, "m1r2": 80, "m1r3": 85, "m1r4": 84, "m1r5": 88, "m1r6": 88, "m1r7": 86, "m1r8": 79, "m1r9": 82, "m1r10": 84, "m1r11": 70, "m1r12": 59, "m1r13": 76, "m1r14": 59, "m1r15": 57, "m1r16": 69, "m1r17": 65, "m1r18": 60, "m1r19": 64, "m1r20": 75, "m2r0": 77, "m2r1": 62, "m2r2": 74, "m2r3": 75, "m2r4": 64, "m2r5": 62, "m2r6": 57, "m2r7": 64, "m2r8": 73, "m2r9": 74, "m2r10": 68, "m2r11": 55, "m2r12": 44, "m2r13": 68, "m2r14": 45, "m2r15": 41, "m2r16": 76, "m2r17": 55, "m2r18": 63, "m2r19": 77, "m2r20": 64}},
      {"model": "XNLI", "score": 67, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 79, "m0r1": 79, "m0r2": 81, "m0r3": 81, "m0r4": 80, "m0r5": 77, "m0r6": 85, "m0r7": 71, "m0r8": 79, "m0r9": 81, "m0r10": 79, "m0r11": 68, "m0r12": 48, "m0r13": 48, "m0r14": 51, "m0r15": 50, "m0r16": 46, "m0r17": 52, "m0r18": 47, "m0r19": 49, "m1r0": 83, "m1r1": 87, "m1r2": 82, "m1r3": 77, "m1r4": 62, "m1r5": 89, "m1r6": 94, "m1r7": 88, "m1r8": 84, "m1r9": 78, "m1r10": 81, "m1r11": 68, "m1r12": 47, "m1r13": 35, "m1r14": 46, "m1r15": 44, "m1r16": 47, "m1r17": 48, "m1r18": 51, "m1r19": 52, "m1r20": 67, "m2r0": 76, "m2r1": 86, "m2r2": 80, "m2r3": 80, "m2r4": 85, "m2r5": 70, "m2r6": 56, "m2r7": 77, "m2r8": 63, "m2r9": 79, "m2r10": 75, "m2r11": 60, "m2r12": 53, "m2r13": 64, "m2r14": 52, "m2r15": 54, "m2r16": 56, "m2r17": 57, "m2r18": 31, "m2r19": 42, "m2r20": 65}},
      {"model": "BLASER 2.0-QE", "score": 81, "setting": "NLLB-200 distilled 600M translations", "metrics": {"m0r0": 87, "m0r1": 86, "m0r2": 86, "m0r3": 85, "m0r4": 83, "m0r5": 82, "m0r6": 87, "m0r7": 81, "m0r8": 87, "m0r9": 83, "m0r10": 85, "m0r11": 82, "m0r12": 70, "m0r13": 83, "m0r14": 77, "m0r15": 79, "m0r16": 83, "m0r17": 79, "m0r18": 61, "m0r19": 70, "m1r0": 90, "m1r1": 94, "m1r2": 89, "m1r3": 92, "m1r4": 85, "m1r5": 87, "m1r6": 87, "m1r7": 97, "m1r8": 78, "m1r9": 87, "m1r10": 89, "m1r11": 81, "m1r12": 73, "m1r13": 83, "m1r14": 78, "m1r15": 79, "m1r16": 80, "m1r17": 79, "m1r18": 58, "m1r19": 68, "m1r20": 83, "m2r0": 85, "m2r1": 77, "m2r2": 84, "m2r3": 80, "m2r4": 80, "m2r5": 71, "m2r6": 85, "m2r7": 70, "m2r8": 88, "m2r9": 73, "m2r10": 79, "m2r11": 77, "m2r12": 45, "m2r13": 80, "m2r14": 74, "m2r15": 67, "m2r16": 56, "m2r17": 66, "m2r18": 66, "m2r19": 67, "m2r20": 74}},
    ];
    return checked(rows, 9);
  },
};
export default board;
