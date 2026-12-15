// WebNLG 2017. Gardent et al., Tables 5–7 and later full-test results on English WebNLG 2017.
// BLEU-4 on all categories of the original English WebNLG 2017 test. The challenge scored lowercased, tokenized text with up to three references. The settings identify later evaluations. Tokenization and BLEU implementations can differ.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W17-3518.pdf';
const digest = 'a227d48582ca59706040c31ba5f616d3aee794f927c8fa1b85e50ed2d3f161df';
const board: Leaderboard = {
  benchmark: 'webnlg-2017',
  static: 'paper',
  url: 'https://aclanthology.org/W17-3518/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "BLEU-4 on all categories of the original English WebNLG 2017 test. The challenge scored lowercased, tokenized text with up to three references. The settings identify later evaluations. Tokenization and BLEU implementations can differ.",
  parts: {
    "seen": {"name": "Seen categories · BLEU", "unit": "score", "better": "higher"},
    "unseen": {"name": "Unseen categories · BLEU", "unit": "score", "better": "higher"},
  },
  stats: {
    "ter": {"name": "TER", "unit": "score", "better": "lower"},
    "seenTer": {"name": "Seen categories · TER", "unit": "score", "better": "lower"},
    "unseenTer": {"name": "Unseen categories · TER", "unit": "score", "better": "lower"},
    "meteor": {"name": "METEOR", "unit": "score", "better": "higher"},
    "seenMeteor": {"name": "Seen categories · METEOR", "unit": "score", "better": "higher"},
    "unseenMeteor": {"name": "Unseen categories · METEOR", "unit": "score", "better": "higher"},
    "bertP": {"name": "BERTScore precision", "unit": "%", "better": "higher"},
    "bertR": {"name": "BERTScore recall", "unit": "%", "better": "higher"},
    "bertF": {"name": "BERTScore F1", "unit": "%", "better": "higher"},
    "nist": {"name": "NIST", "unit": "score", "better": "higher"},
    "rougeL": {"name": "ROUGE-L", "unit": "score", "better": "higher"},
    "cider": {"name": "CIDEr", "unit": "score", "better": "higher"},
    "omissions": {"name": "Omissions per fact", "unit": "score", "better": "lower"},
    "hallucinations": {"name": "Hallucinations per example", "unit": "score", "better": "lower"},
    "parentWord": {"name": "PARENT · word overlap", "unit": "score", "better": "higher"},
    "parentCo": {"name": "PARENT · co-occurrence", "unit": "score", "better": "higher"},
    "seenBleuVar": {"name": "Seen BLEU variance", "unit": "score"},
    "unseenBleuVar": {"name": "Unseen BLEU variance", "unit": "score"},
    "bleuVar": {"name": "BLEU variance", "unit": "score"},
    "seenMeteorVar": {"name": "Seen METEOR variance · squared points", "unit": "score"},
    "unseenMeteorVar": {"name": "Unseen METEOR variance · squared points", "unit": "score"},
    "meteorVar": {"name": "METEOR variance · squared points", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2020.acl-main.224.pdf'))).digest('hex') !== '264688bf8a64f32a65f90c067424654130719e076b413be56edc8169d75a860a') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2021.naacl-main.37.pdf'))).digest('hex') !== '245db9453844d686612a1b592943898ceb95dc14a9a9c1ff97d0a8fec60c24ee') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2021.acl-srw.2.pdf'))).digest('hex') !== 'db4f2c2d99858e9cb504d0134464e1b7f2004abe4cd38b6a3ec533d0c9438c38') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2020.inlg-1.14.pdf'))).digest('hex') !== 'bb50589d09b27e1ef1032da6aca45458dd3b59248adb2d9607a9d83944ce1a31') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2021.findings-emnlp.76.pdf'))).digest('hex') !== '923272b1799c16232d0541141d937c452d34c47c6137e9eaf109edec9ad13ce3') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2020.inlg-1.9.pdf'))).digest('hex') !== '0741b9025107d514ef98e5f073dd21ed0171ca94ba55996d44fd6267755e629e') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2022.acl-long.271.pdf'))).digest('hex') !== '0fb13b3e641af3379d5a675197a9d126263851427209f8a73dca7f3aaf588382') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2022.findings-acl.223.pdf'))).digest('hex') !== '752f602cb2da16fb0e56e2fd58ac649ea034a9e5e1b6af447c39ab0c686c60a6') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2023.findings-acl.704.pdf'))).digest('hex') !== 'd669fe57a5f6dde54dd4072f57e338b9f807bf38c2866471a9ba38fc61285a40') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Melbourne", "score": 45.13, "setting": "WebNLG 2017 challenge", "submitter": "University of Melbourne", "metrics": {"ter": 0.47, "meteor": 0.37, "seen": 54.52, "seenTer": 0.4, "seenMeteor": 0.41, "unseen": 33.27, "unseenTer": 0.55, "unseenMeteor": 0.33}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "Tilb-SMT", "score": 44.28, "setting": "WebNLG 2017 challenge", "submitter": "Tilburg University", "metrics": {"ter": 0.53, "meteor": 0.38, "seenMeteor": 0.42, "seen": 54.29, "seenTer": 0.47, "unseenMeteor": 0.33, "unseen": 29.88, "unseenTer": 0.61}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "PKUWriter", "score": 39.88, "setting": "WebNLG 2017 challenge", "submitter": "Peking University", "metrics": {"ter": 0.55, "meteor": 0.31, "seenTer": 0.45, "seen": 51.23, "seenMeteor": 0.37, "unseen": 25.36, "unseenTer": 0.67, "unseenMeteor": 0.24}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "UPF-FORGe", "score": 38.65, "setting": "WebNLG 2017 challenge", "submitter": "Universitat Pompeu Fabra", "metrics": {"meteor": 0.39, "ter": 0.55, "seenMeteor": 0.4, "seen": 40.88, "seenTer": 0.55, "unseen": 35.7, "unseenTer": 0.55, "unseenMeteor": 0.37}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "Tilb-Pipeline", "score": 35.29, "setting": "WebNLG 2017 challenge", "submitter": "Tilburg University", "metrics": {"ter": 0.56, "meteor": 0.3, "seen": 44.34, "seenTer": 0.48, "seenMeteor": 0.38, "unseenTer": 0.65, "unseen": 20.65, "unseenMeteor": 0.21}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "Tilb-NMT", "score": 34.6, "setting": "WebNLG 2017 challenge", "submitter": "Tilburg University", "metrics": {"meteor": 0.34, "ter": 0.6, "seenMeteor": 0.38, "seen": 43.28, "seenTer": 0.51, "unseenMeteor": 0.31, "unseen": 25.12, "unseenTer": 0.72}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "WebNLG OpenNMT baseline", "score": 33.24, "setting": "WebNLG 2017 challenge", "metrics": {"ter": 0.61, "meteor": 0.23, "seenTer": 0.44, "seen": 52.39, "seenMeteor": 0.37, "unseenTer": 0.8, "unseen": 6.13, "unseenMeteor": 0.07}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "ADAPT", "score": 31.06, "setting": "WebNLG 2017 challenge", "submitter": "ADAPT Centre", "metrics": {"meteor": 0.31, "ter": 0.84, "seen": 60.59, "seenTer": 0.37, "seenMeteor": 0.44, "unseen": 10.53, "unseenMeteor": 0.19, "unseenTer": 1.4}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "UIT-VNU-HCM", "score": 7.07, "setting": "WebNLG 2017 challenge", "submitter": "University of Information Technology, VNU-HCM", "metrics": {"ter": 0.82, "meteor": 0.09, "seen": 19.87, "seenTer": 0.78, "seenMeteor": 0.15, "unseenTer": 0.87, "unseen": 0.11, "unseenMeteor": 0.03}, "link": "https://aclanthology.org/W17-3518.pdf#page=7"},
      {"model": "GTR-LSTM", "score": 37.1, "setting": "Zhao et al. · official evaluation scripts", "metrics": {"seen": 54, "unseen": 29.2, "seenMeteor": 0.37, "unseenMeteor": 0.28, "meteor": 0.31, "seenTer": 0.45, "unseenTer": 0.6, "ter": 0.55}, "link": "https://aclanthology.org/2020.acl-main.224.pdf#page=7"},
      {"model": "Pipeline GRU", "score": 42.73, "setting": "Zhao et al. · official evaluation scripts", "metrics": {"seen": 56.09, "unseen": 25.12, "seenMeteor": 0.42, "unseenMeteor": 0.22, "meteor": 0.33, "seenTer": 0.39, "unseenTer": 0.64, "ter": 0.51}, "link": "https://aclanthology.org/2020.acl-main.224.pdf#page=7"},
      {"model": "Pipeline Transformer", "score": 42.41, "setting": "Zhao et al. · official evaluation scripts", "metrics": {"seen": 56.28, "unseen": 23.04, "seenMeteor": 0.42, "unseenMeteor": 0.21, "meteor": 0.32, "seenTer": 0.39, "unseenTer": 0.63, "ter": 0.5}, "link": "https://aclanthology.org/2020.acl-main.224.pdf#page=7"},
      {"model": "Step-by-Step (BestPlan)", "score": 47.24, "setting": "Zhao et al. · official evaluation scripts", "metrics": {"seen": 53.3, "unseen": 34.41, "seenMeteor": 0.44, "unseenMeteor": 0.34, "meteor": 0.39, "seenTer": 0.47, "unseenTer": 0.56, "ter": 0.51}, "link": "https://aclanthology.org/2020.acl-main.224.pdf#page=7"},
      {"model": "PlanEnc", "score": 52.78, "setting": "Zhao et al. · official evaluation scripts", "trials": 10, "metrics": {"seen": 64.42, "unseen": 38.23, "seenMeteor": 0.45, "unseenMeteor": 0.37, "meteor": 0.41, "seenTer": 0.33, "unseenTer": 0.53, "ter": 0.42}, "link": "https://aclanthology.org/2020.acl-main.224.pdf#page=7"},
      {"model": "DualEnc", "score": 51.42, "setting": "Zhao et al. · official evaluation scripts", "trials": 10, "metrics": {"seen": 63.45, "unseen": 36.73, "seenMeteor": 0.46, "unseenMeteor": 0.37, "meteor": 0.41, "seenTer": 0.34, "unseenTer": 0.55, "ter": 0.44}, "link": "https://aclanthology.org/2020.acl-main.224.pdf#page=7"},
      {"model": "Baseline Transformer (WebNLG fine-tune)", "score": 31.81, "setting": "Nan et al. · webnlg", "metrics": {"seen": 49.81, "unseen": 5.51, "seenMeteor": 0.39, "unseenMeteor": 0.09, "meteor": 0.24, "seenTer": 0.47, "unseenTer": 0.86, "ter": 0.64}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "Baseline Transformer (WebNLG fine-tune)", "score": 39.98, "setting": "Nan et al. · webnlg+dart_decl_sents", "metrics": {"seen": 52.31, "unseen": 8.96, "seenMeteor": 0.4, "unseenMeteor": 0.07, "meteor": 0.25, "seenTer": 0.45, "unseenTer": 0.79, "ter": 0.6}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "Baseline Transformer (WebNLG fine-tune)", "score": 36.36, "setting": "Nan et al. · webnlg+dart_human_annotated", "metrics": {"seen": 53.68, "unseen": 7.02, "seenMeteor": 0.4, "unseenMeteor": 0.09, "meteor": 0.26, "seenTer": 0.43, "unseenTer": 0.79, "ter": 0.59}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "Baseline Transformer (WebNLG fine-tune)", "score": 38.51, "setting": "Nan et al. · webnlg+dart_ontology", "metrics": {"seen": 53.4, "unseen": 8.54, "seenMeteor": 0.41, "unseenMeteor": 0.08, "meteor": 0.26, "seenTer": 0.44, "unseenTer": 0.8, "ter": 0.6}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "Baseline Transformer (WebNLG fine-tune)", "score": 32.36, "setting": "Nan et al. · webnlg+dart_e2e", "metrics": {"seen": 51.76, "unseen": 5.92, "seenMeteor": 0.4, "unseenMeteor": 0.09, "meteor": 0.25, "seenTer": 0.45, "unseenTer": 0.86, "ter": 0.63}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "Baseline Transformer (WebNLG fine-tune)", "score": 39.11, "setting": "Nan et al. · webnlg+dart_full", "metrics": {"seen": 54.99, "unseen": 8.64, "seenMeteor": 0.4, "unseenMeteor": 0.08, "meteor": 0.25, "seenTer": 0.42, "unseenTer": 0.81, "ter": 0.6}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-base (WebNLG fine-tune)", "score": 53.36, "setting": "Nan et al. · webnlg", "metrics": {"seen": 63.02, "unseen": 41.74, "seenMeteor": 0.45, "unseenMeteor": 0.35, "meteor": 0.4, "seenTer": 0.33, "unseenTer": 0.52, "ter": 0.42}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-base (WebNLG fine-tune)", "score": 53.64, "setting": "Nan et al. · webnlg+dart_decl_sents", "metrics": {"seen": 62.71, "unseen": 42.51, "seenMeteor": 0.45, "unseenMeteor": 0.36, "meteor": 0.4, "seenTer": 0.34, "unseenTer": 0.51, "ter": 0.41}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-base (WebNLG fine-tune)", "score": 55.14, "setting": "Nan et al. · webnlg+dart_human_annotated", "metrics": {"seen": 62.36, "unseen": 46.21, "seenMeteor": 0.44, "unseenMeteor": 0.37, "meteor": 0.41, "seenTer": 0.34, "unseenTer": 0.45, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-base (WebNLG fine-tune)", "score": 55.54, "setting": "Nan et al. · webnlg+dart_ontology", "metrics": {"seen": 62.62, "unseen": 46.74, "seenMeteor": 0.44, "unseenMeteor": 0.38, "meteor": 0.41, "seenTer": 0.34, "unseenTer": 0.45, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-base (WebNLG fine-tune)", "score": 51.17, "setting": "Nan et al. · webnlg+dart_e2e", "metrics": {"seen": 64, "unseen": 35.07, "seenMeteor": 0.45, "unseenMeteor": 0.33, "meteor": 0.4, "seenTer": 0.33, "unseenTer": 0.61, "ter": 0.46}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-base (WebNLG fine-tune)", "score": 55.52, "setting": "Nan et al. · webnlg+dart_full", "metrics": {"seen": 63.66, "unseen": 45.48, "seenMeteor": 0.45, "unseenMeteor": 0.37, "meteor": 0.41, "seenTer": 0.33, "unseenTer": 0.47, "ter": 0.4}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-large (WebNLG fine-tune)", "score": 54.95, "setting": "Nan et al. · webnlg", "metrics": {"seen": 63.71, "unseen": 44.17, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.42, "seenTer": 0.33, "unseenTer": 0.51, "ter": 0.41}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-large (WebNLG fine-tune)", "score": 56.79, "setting": "Nan et al. · webnlg+dart_decl_sents", "metrics": {"seen": 65.18, "unseen": 46.79, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.42, "seenTer": 0.32, "unseenTer": 0.48, "ter": 0.4}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-large (WebNLG fine-tune)", "score": 58.06, "setting": "Nan et al. · webnlg+dart_human_annotated", "metrics": {"seen": 64.51, "unseen": 50.2, "seenMeteor": 0.46, "unseenMeteor": 0.4, "meteor": 0.43, "seenTer": 0.32, "unseenTer": 0.44, "ter": 0.38}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-large (WebNLG fine-tune)", "score": 57.65, "setting": "Nan et al. · webnlg+dart_ontology", "metrics": {"seen": 64.19, "unseen": 49.62, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.43, "seenTer": 0.33, "unseenTer": 0.45, "ter": 0.38}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-large (WebNLG fine-tune)", "score": 48.24, "setting": "Nan et al. · webnlg+dart_e2e", "metrics": {"seen": 65.06, "unseen": 30.17, "seenMeteor": 0.46, "unseenMeteor": 0.33, "meteor": 0.4, "seenTer": 0.32, "unseenTer": 0.69, "ter": 0.49}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "BART-large (WebNLG fine-tune)", "score": 57.44, "setting": "Nan et al. · webnlg+dart_full", "metrics": {"seen": 65.24, "unseen": 47.96, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.43, "seenTer": 0.32, "unseenTer": 0.46, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-small (WebNLG fine-tune)", "score": 56.57, "setting": "Nan et al. · webnlg", "metrics": {"seen": 65.3, "unseen": 45.58, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.43, "seenTer": 0.32, "unseenTer": 0.49, "ter": 0.4}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-small (WebNLG fine-tune)", "score": 56.27, "setting": "Nan et al. · webnlg+dart_decl_sents", "metrics": {"seen": 64.18, "unseen": 46.61, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.43, "seenTer": 0.33, "unseenTer": 0.48, "ter": 0.4}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-small (WebNLG fine-tune)", "score": 57.32, "setting": "Nan et al. · webnlg+dart_human_annotated", "metrics": {"seen": 65.05, "unseen": 47.81, "seenMeteor": 0.46, "unseenMeteor": 0.4, "meteor": 0.43, "seenTer": 0.33, "unseenTer": 0.46, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-small (WebNLG fine-tune)", "score": 57.24, "setting": "Nan et al. · webnlg+dart_ontology", "metrics": {"seen": 65.17, "unseen": 47.49, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.43, "seenTer": 0.32, "unseenTer": 0.47, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-small (WebNLG fine-tune)", "score": 54.56, "setting": "Nan et al. · webnlg+dart_e2e", "metrics": {"seen": 65.56, "unseen": 41.28, "seenMeteor": 0.46, "unseenMeteor": 0.38, "meteor": 0.42, "seenTer": 0.32, "unseenTer": 0.54, "ter": 0.42}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-small (WebNLG fine-tune)", "score": 57.01, "setting": "Nan et al. · webnlg+dart_full", "metrics": {"seen": 64.7, "unseen": 47.56, "seenMeteor": 0.46, "unseenMeteor": 0.39, "meteor": 0.43, "seenTer": 0.33, "unseenTer": 0.47, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-base (WebNLG fine-tune)", "score": 59.44, "setting": "Nan et al. · webnlg", "metrics": {"seen": 64.89, "unseen": 52.86, "seenMeteor": 0.46, "unseenMeteor": 0.42, "meteor": 0.44, "seenTer": 0.33, "unseenTer": 0.42, "ter": 0.37}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-base (WebNLG fine-tune)", "score": 58.81, "setting": "Nan et al. · webnlg+dart_decl_sents", "metrics": {"seen": 65.44, "unseen": 50.8, "seenMeteor": 0.46, "unseenMeteor": 0.41, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.43, "ter": 0.37}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-base (WebNLG fine-tune)", "score": 58.8, "setting": "Nan et al. · webnlg+dart_human_annotated", "metrics": {"seen": 65.42, "unseen": 50.71, "seenMeteor": 0.46, "unseenMeteor": 0.41, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.43, "ter": 0.37}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-base (WebNLG fine-tune)", "score": 59.04, "setting": "Nan et al. · webnlg+dart_ontology", "metrics": {"seen": 65.17, "unseen": 51.49, "seenMeteor": 0.46, "unseenMeteor": 0.41, "meteor": 0.44, "seenTer": 0.33, "unseenTer": 0.43, "ter": 0.37}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-base (WebNLG fine-tune)", "score": 58.19, "setting": "Nan et al. · webnlg+dart_e2e", "metrics": {"seen": 65.11, "unseen": 49.64, "seenMeteor": 0.46, "unseenMeteor": 0.41, "meteor": 0.44, "seenTer": 0.33, "unseenTer": 0.46, "ter": 0.39}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-base (WebNLG fine-tune)", "score": 59.5, "setting": "Nan et al. · webnlg+dart_full", "metrics": {"seen": 65.99, "unseen": 51.68, "seenMeteor": 0.46, "unseenMeteor": 0.42, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.43, "ter": 0.37}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large (WebNLG fine-tune)", "score": 59.95, "setting": "Nan et al. · webnlg", "metrics": {"seen": 64.89, "unseen": 54.01, "seenMeteor": 0.46, "unseenMeteor": 0.43, "meteor": 0.44, "seenTer": 0.34, "unseenTer": 0.41, "ter": 0.37}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large (WebNLG fine-tune)", "score": 60.12, "setting": "Nan et al. · webnlg+dart_decl_sents", "metrics": {"seen": 65.97, "unseen": 53, "seenMeteor": 0.46, "unseenMeteor": 0.42, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.41, "ter": 0.36}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large (WebNLG fine-tune)", "score": 61.44, "setting": "Nan et al. · webnlg+dart_human_annotated", "metrics": {"seen": 65.82, "unseen": 56.01, "seenMeteor": 0.46, "unseenMeteor": 0.43, "meteor": 0.45, "seenTer": 0.32, "unseenTer": 0.38, "ter": 0.35}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large (WebNLG fine-tune)", "score": 60.9, "setting": "Nan et al. · webnlg+dart_ontology", "metrics": {"seen": 65.53, "unseen": 55.2, "seenMeteor": 0.46, "unseenMeteor": 0.42, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.38, "ter": 0.35}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large (WebNLG fine-tune)", "score": 60.76, "setting": "Nan et al. · webnlg+dart_e2e", "metrics": {"seen": 66.27, "unseen": 54.13, "seenMeteor": 0.46, "unseenMeteor": 0.43, "meteor": 0.45, "seenTer": 0.32, "unseenTer": 0.41, "ter": 0.36}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large (WebNLG fine-tune)", "score": 60.64, "setting": "Nan et al. · webnlg+dart_full", "metrics": {"seen": 65.78, "unseen": 54.35, "seenMeteor": 0.46, "unseenMeteor": 0.42, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.39, "ter": 0.35}, "link": "https://aclanthology.org/2021.naacl-main.37.pdf#page=12"},
      {"model": "T5-large + Wiki + Position", "score": 60.56, "setting": "Wang et al. · Wikipedia fine-tuning and position embeddings", "metrics": {"seen": 66.07, "unseen": 53.87, "seenMeteor": 0.46, "unseenMeteor": 0.42, "meteor": 0.44, "seenTer": 0.32, "unseenTer": 0.41, "ter": 0.36, "bertP": 96.36, "bertR": 96.13, "bertF": 96.21}, "link": "https://aclanthology.org/2021.acl-srw.2.pdf#page=3"},
      {"model": "T5-Small (WebNLG fine-tune)", "score": 52, "setting": "Kale and Rastogi · up to 5,000 steps", "params": 0.06, "metrics": {"seen": 62.6, "unseen": 38.8, "meteor": 0.41, "seenMeteor": 0.45, "unseenMeteor": 0.37}, "link": "https://aclanthology.org/2020.inlg-1.14.pdf#page=3"},
      {"model": "T5-Base (WebNLG fine-tune)", "score": 55.2, "setting": "Kale and Rastogi · up to 5,000 steps", "params": 0.22, "metrics": {"seen": 64.7, "unseen": 49.4, "meteor": 0.43, "seenMeteor": 0.46, "unseenMeteor": 0.41}, "link": "https://aclanthology.org/2020.inlg-1.14.pdf#page=3"},
      {"model": "T5-Large (WebNLG fine-tune)", "score": 57.1, "setting": "Kale and Rastogi · up to 5,000 steps", "params": 0.77, "metrics": {"seen": 63.9, "unseen": 52.8, "meteor": 0.44, "seenMeteor": 0.46, "unseenMeteor": 0.41}, "link": "https://aclanthology.org/2020.inlg-1.14.pdf#page=3"},
      {"model": "T5-3B (WebNLG fine-tune)", "score": 54, "setting": "Kale and Rastogi · up to 5,000 steps", "params": 3, "metrics": {"seen": 62.8, "unseen": 52, "meteor": 0.43, "seenMeteor": 0.45, "unseenMeteor": 0.42}, "link": "https://aclanthology.org/2020.inlg-1.14.pdf#page=3"},
      {"model": "Switch-GPT", "score": 52.17, "setting": "Su et al. · WebNLG test", "metrics": {"seen": 60.98, "seenMeteor": 0.43, "unseen": 40.67, "unseenMeteor": 0.34, "meteor": 0.4}, "link": "https://aclanthology.org/2021.findings-emnlp.76.pdf#page=6"},
      {"model": "PlanGen", "score": 60.51, "setting": "Su et al. · WebNLG test", "metrics": {"seen": 65.42, "seenMeteor": 0.48, "unseen": 54.52, "unseenMeteor": 0.44, "meteor": 0.46}, "link": "https://aclanthology.org/2021.findings-emnlp.76.pdf#page=6"},
      {"model": "Iterative text editing (Kasner and Dušek)", "score": 27.7, "setting": "Template ranking · v1.4, E2E metrics", "metrics": {"nist": 6.328, "meteor": 0.379, "rougeL": 0.524, "cider": 1.614}, "link": "https://aclanthology.org/2020.inlg-1.9.pdf#page=4"},
      {"model": "Iterative text editing (Kasner and Dušek)", "score": 28.8, "setting": "Zero-shot fusion · v1.4, E2E metrics", "metrics": {"nist": 6.677, "meteor": 0.385, "rougeL": 0.53, "cider": 1.751}, "link": "https://aclanthology.org/2020.inlg-1.9.pdf#page=4"},
      {"model": "Iterative text editing (Kasner and Dušek)", "score": 35.3, "setting": "In-domain fusion · v1.4, E2E metrics", "metrics": {"nist": 7.923, "meteor": 0.386, "rougeL": 0.555, "cider": 2.515}, "link": "https://aclanthology.org/2020.inlg-1.9.pdf#page=4"},
      {"model": "Neural Pipeline (3-stage)", "score": 42.92, "setting": "Full WikiFluent · v1.4, E2E metrics", "metrics": {"meteor": 0.3907, "omissions": 0.051, "hallucinations": 0.148}, "link": "https://aclanthology.org/2022.acl-long.271.pdf#page=8"},
      {"model": "Neural Pipeline (2-stage)", "score": 42.9, "setting": "Full WikiFluent · v1.4, E2E metrics", "metrics": {"meteor": 0.3928, "omissions": 0.043, "hallucinations": 0.125}, "link": "https://aclanthology.org/2022.acl-long.271.pdf#page=8"},
      {"model": "Neural Pipeline (1-stage)", "score": 39.08, "setting": "Full WikiFluent · v1.4, E2E metrics", "metrics": {"meteor": 0.3894, "omissions": 0.071, "hallucinations": 0.204}, "link": "https://aclanthology.org/2022.acl-long.271.pdf#page=8"},
      {"model": "Neural Pipeline (3-stage)", "score": 43.19, "setting": "Filtered WikiFluent · v1.4, E2E metrics", "metrics": {"meteor": 0.3913, "omissions": 0.152, "hallucinations": 0.073}, "link": "https://aclanthology.org/2022.acl-long.271.pdf#page=8"},
      {"model": "Neural Pipeline (2-stage)", "score": 43.49, "setting": "Filtered WikiFluent · v1.4, E2E metrics", "metrics": {"meteor": 0.3932, "omissions": 0.146, "hallucinations": 0.096}, "link": "https://aclanthology.org/2022.acl-long.271.pdf#page=8"},
      {"model": "Neural Pipeline (1-stage)", "score": 42.99, "setting": "Filtered WikiFluent · v1.4, E2E metrics", "metrics": {"meteor": 0.3881, "omissions": 0.202, "hallucinations": 0.093}, "link": "https://aclanthology.org/2022.acl-long.271.pdf#page=8"},
      {"model": "T5-base (uFACT)", "score": 18.89, "setting": "U · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 33.32, "parentCo": 44.43, "meteor": 0.4828}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 42.03, "setting": "F · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 43.62, "parentCo": 55.57, "meteor": 0.6028}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 39.1, "setting": "F-F · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 45.32, "parentCo": 58.19, "meteor": 0.6136}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 40.61, "setting": "F-F-F · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 44.47, "parentCo": 56.17, "meteor": 0.6013}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 41.48, "setting": "F-U · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 46.49, "parentCo": 58.95, "meteor": 0.6181}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 40.88, "setting": "F-U-U · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 46.02, "parentCo": 58.54, "meteor": 0.6159}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 33.71, "setting": "F-U-U without tags · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 43.63, "parentCo": 59.32, "meteor": 0.6006}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 25.16, "setting": "U-F-F · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 37.54, "parentCo": 48.7, "meteor": 0.5102}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "T5-base (uFACT)", "score": 18.85, "setting": "U-U-U · one epoch, batch size 8", "trials": 5, "metrics": {"parentWord": 38.07, "parentCo": 51.04, "meteor": 0.5231}, "link": "https://aclanthology.org/2022.findings-acl.223.pdf#page=3"},
      {"model": "GPT-2-large (WebNLG fine-tune)", "score": 55.5, "setting": "Saha et al. · supervised", "metrics": {"seen": 65.3, "unseen": 43.1, "seenMeteor": 0.46, "unseenMeteor": 0.38, "meteor": 0.42}, "link": "https://aclanthology.org/2023.findings-acl.704.pdf#page=6"},
      {"model": "OPT-175B", "score": 33.6, "setting": "Direct prompting · 1 demonstration", "trials": 3, "params": 175, "metrics": {"seen": 33.1, "unseen": 34.2, "seenMeteor": 0.304, "unseenMeteor": 0.312, "meteor": 0.308, "seenBleuVar": 0.3, "unseenBleuVar": 0.1, "bleuVar": 0.1, "seenMeteorVar": 0.1, "unseenMeteorVar": 0.1, "meteorVar": 0.1}, "link": "https://aclanthology.org/2023.findings-acl.704.pdf#page=6"},
      {"model": "OPT-175B", "score": 39.5, "setting": "Direct prompting · 5 demonstrations", "trials": 3, "params": 175, "metrics": {"seen": 39.9, "unseen": 38.9, "seenMeteor": 0.343, "unseenMeteor": 0.343, "meteor": 0.344, "seenBleuVar": 0.3, "unseenBleuVar": 0.3, "bleuVar": 0.1, "seenMeteorVar": 0.1, "unseenMeteorVar": 0.3, "meteorVar": 0.1}, "link": "https://aclanthology.org/2023.findings-acl.704.pdf#page=6"},
      {"model": "OPT-175B", "score": 18, "setting": "Chain of thought · 1 demonstration", "trials": 3, "params": 175, "metrics": {"seen": 22.2, "unseen": 14.9, "seenMeteor": 0.223, "unseenMeteor": 0.229, "meteor": 0.226, "seenBleuVar": 0.2, "unseenBleuVar": 0.2, "bleuVar": 0.1, "seenMeteorVar": 0.1, "unseenMeteorVar": 0.2, "meteorVar": 0.1}, "link": "https://aclanthology.org/2023.findings-acl.704.pdf#page=6"},
      {"model": "MURMUR", "score": 41.3, "setting": "OPT-175B generator and DeBERTa-base scorer · 1 demonstration", "trials": 3, "metrics": {"seen": 41.4, "unseen": 41.1, "seenMeteor": 0.371, "unseenMeteor": 0.371, "meteor": 0.371, "seenBleuVar": 0, "unseenBleuVar": 0, "bleuVar": 0, "seenMeteorVar": 0, "unseenMeteorVar": 0, "meteorVar": 0}, "link": "https://aclanthology.org/2023.findings-acl.704.pdf#page=6"},
    ];
    return checked(rows, 81);
  },
};
export default board;
