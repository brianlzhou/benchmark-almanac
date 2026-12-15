// ToxiCN. Table 7, Figure 3 and Appendix Table E1.
// We average weighted F1 equally across toxic identification, toxic type, targeted group and expression category. The authors average five random seeds and select models on the test set. TKE adds toxic knowledge embeddings.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.acl-long.898.pdf';
const digest = 'cb2d15d63c8e3acf958b1468188afaa1b2036777164460ed46888f2c4d9299db';
const board: Leaderboard = {
  benchmark: 'toxicn',
  static: 'paper',
  url: 'https://aclanthology.org/2023.acl-long.898/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average weighted F1 equally across toxic identification, toxic type, targeted group and expression category. The authors average five random seeds and select models on the test set. TKE adds toxic knowledge embeddings.",
  parts: {
    "toxicIdentification": {"name": "Toxic identification", "unit": "%", "better": "higher"},
    "toxicType": {"name": "Toxic type", "unit": "%", "better": "higher"},
    "targetedGroup": {"name": "Targeted group", "unit": "%", "better": "higher"},
    "expressionCategory": {"name": "Expression category", "unit": "%", "better": "higher"},
  },
  stats: {
    "toxicIdentificationP": {"name": "Toxic identification precision", "unit": "%", "better": "higher"},
    "toxicIdentificationPSd": {"name": "Toxic identification precision SD", "unit": "%", "better": "lower"},
    "toxicIdentificationR": {"name": "Toxic identification recall", "unit": "%", "better": "higher"},
    "toxicIdentificationRSd": {"name": "Toxic identification recall SD", "unit": "%", "better": "lower"},
    "toxicIdentificationF1Sd": {"name": "Toxic identification F1 SD", "unit": "%", "better": "lower"},
    "toxicTypeP": {"name": "Toxic type precision", "unit": "%", "better": "higher"},
    "toxicTypePSd": {"name": "Toxic type precision SD", "unit": "%", "better": "lower"},
    "toxicTypeR": {"name": "Toxic type recall", "unit": "%", "better": "higher"},
    "toxicTypeRSd": {"name": "Toxic type recall SD", "unit": "%", "better": "lower"},
    "toxicTypeF1Sd": {"name": "Toxic type F1 SD", "unit": "%", "better": "lower"},
    "targetedGroupP": {"name": "Targeted group precision", "unit": "%", "better": "higher"},
    "targetedGroupPSd": {"name": "Targeted group precision SD", "unit": "%", "better": "lower"},
    "targetedGroupR": {"name": "Targeted group recall", "unit": "%", "better": "higher"},
    "targetedGroupRSd": {"name": "Targeted group recall SD", "unit": "%", "better": "lower"},
    "targetedGroupF1Sd": {"name": "Targeted group F1 SD", "unit": "%", "better": "lower"},
    "expressionCategoryP": {"name": "Expression category precision", "unit": "%", "better": "higher"},
    "expressionCategoryPSd": {"name": "Expression category precision SD", "unit": "%", "better": "lower"},
    "expressionCategoryR": {"name": "Expression category recall", "unit": "%", "better": "higher"},
    "expressionCategoryRSd": {"name": "Expression category recall SD", "unit": "%", "better": "lower"},
    "expressionCategoryF1Sd": {"name": "Expression category F1 SD", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "BiLSTM with Tencent embeddings (ToxiCN fine-tune)", "score": 64.2, "setting": "Baseline, 20 epochs, batch 64, LR 0.001", "trials": 5, "metrics": {"toxicIdentificationP": 73.7, "toxicIdentificationPSd": 0.6, "toxicIdentificationR": 72.7, "toxicIdentificationRSd": 0.4, "toxicIdentification": 72.9, "toxicIdentificationF1Sd": 0.4, "toxicTypeP": 77.7, "toxicTypePSd": 2.2, "toxicTypeR": 70.4, "toxicTypeRSd": 1.2, "toxicType": 73.7, "toxicTypeF1Sd": 0.5, "targetedGroupP": 61.1, "targetedGroupPSd": 1.2, "targetedGroupR": 64.4, "targetedGroupRSd": 0.7, "targetedGroup": 62.2, "targetedGroupF1Sd": 0.5, "expressionCategoryP": 49.7, "expressionCategoryPSd": 1.6, "expressionCategoryR": 48.6, "expressionCategoryRSd": 1.1, "expressionCategory": 48, "expressionCategoryF1Sd": 1}},
      {"model": "BiLSTM with Tencent embeddings (ToxiCN fine-tune)", "score": 66.2, "setting": "TKE, 20 epochs, batch 64, LR 0.001", "trials": 5, "metrics": {"toxicIdentificationP": 75.4, "toxicIdentificationPSd": 0.5, "toxicIdentificationR": 74.8, "toxicIdentificationRSd": 0.5, "toxicIdentification": 74.9, "toxicIdentificationF1Sd": 0.4, "toxicTypeP": 79.2, "toxicTypePSd": 2, "toxicTypeR": 69.6, "toxicTypeRSd": 1.4, "toxicType": 73.6, "toxicTypeF1Sd": 0.4, "targetedGroupP": 58.8, "targetedGroupPSd": 0.9, "targetedGroupR": 68.6, "targetedGroupRSd": 1.3, "targetedGroup": 62.8, "targetedGroupF1Sd": 0.7, "expressionCategoryP": 51.2, "expressionCategoryPSd": 1.9, "expressionCategoryR": 56.8, "expressionCategoryRSd": 1.7, "expressionCategory": 53.5, "expressionCategoryF1Sd": 1.3}},
      {"model": "bert-base-chinese (ToxiCN fine-tune)", "score": 71.125, "setting": "Baseline, 5 epochs, batch 32, LR 0.00001", "trials": 5, "metrics": {"toxicIdentificationP": 80, "toxicIdentificationPSd": 0.2, "toxicIdentificationR": 79.7, "toxicIdentificationRSd": 0.2, "toxicIdentification": 79.7, "toxicIdentificationF1Sd": 0.2, "toxicTypeP": 82.8, "toxicTypePSd": 0.9, "toxicTypeR": 73.1, "toxicTypeRSd": 1, "toxicType": 77.3, "toxicTypeF1Sd": 0.4, "targetedGroupP": 71.1, "targetedGroupPSd": 0.9, "targetedGroupR": 71.9, "targetedGroupRSd": 1, "targetedGroup": 72.2, "targetedGroupF1Sd": 0.4, "expressionCategoryP": 55.9, "expressionCategoryPSd": 1.1, "expressionCategoryR": 56.4, "expressionCategoryRSd": 1.3, "expressionCategory": 55.3, "expressionCategoryF1Sd": 1.1}},
      {"model": "bert-base-chinese (ToxiCN fine-tune)", "score": 71.45, "setting": "TKE, 5 epochs, batch 32, LR 0.00001", "trials": 5, "metrics": {"toxicIdentificationP": 80.4, "toxicIdentificationPSd": 0.3, "toxicIdentificationR": 80.2, "toxicIdentificationRSd": 0.3, "toxicIdentification": 80, "toxicIdentificationF1Sd": 0.3, "toxicTypeP": 80.2, "toxicTypePSd": 1.3, "toxicTypeR": 75.2, "toxicTypeRSd": 0.9, "toxicType": 77.3, "toxicTypeF1Sd": 0.2, "targetedGroupP": 73.3, "targetedGroupPSd": 1.2, "targetedGroupR": 72.6, "targetedGroupRSd": 0.9, "targetedGroup": 72.6, "targetedGroupF1Sd": 0.4, "expressionCategoryP": 53.5, "expressionCategoryPSd": 2, "expressionCategoryR": 60.9, "expressionCategoryRSd": 0.5, "expressionCategory": 55.9, "expressionCategoryF1Sd": 0.9}},
      {"model": "chinese-roberta-wwm-ext (ToxiCN fine-tune)", "score": 71.5, "setting": "Baseline, 5 epochs, batch 32, LR 0.00001", "trials": 5, "metrics": {"toxicIdentificationP": 80.8, "toxicIdentificationPSd": 0.2, "toxicIdentificationR": 80.2, "toxicIdentificationRSd": 0.3, "toxicIdentification": 80.3, "toxicIdentificationF1Sd": 0.3, "toxicTypeP": 80.5, "toxicTypePSd": 0.9, "toxicTypeR": 74.6, "toxicTypeRSd": 0.5, "toxicType": 77.3, "toxicTypeF1Sd": 0.3, "targetedGroupP": 71.8, "targetedGroupPSd": 1.4, "targetedGroupR": 73.9, "targetedGroupRSd": 1.1, "targetedGroup": 72.6, "targetedGroupF1Sd": 0.5, "expressionCategoryP": 54.2, "expressionCategoryPSd": 1.2, "expressionCategoryR": 58.7, "expressionCategoryRSd": 1.1, "expressionCategory": 55.8, "expressionCategoryF1Sd": 0.6}},
      {"model": "chinese-roberta-wwm-ext (ToxiCN fine-tune)", "score": 72.025, "setting": "TKE, 5 epochs, batch 32, LR 0.00001", "trials": 5, "metrics": {"toxicIdentificationP": 80.9, "toxicIdentificationPSd": 0.3, "toxicIdentificationR": 80.5, "toxicIdentificationRSd": 0.3, "toxicIdentification": 80.6, "toxicIdentificationF1Sd": 0.3, "toxicTypeP": 79.8, "toxicTypePSd": 1.8, "toxicTypeR": 76.1, "toxicTypeRSd": 1.2, "toxicType": 77.7, "toxicTypeF1Sd": 0.4, "targetedGroupP": 72.5, "targetedGroupPSd": 0.9, "targetedGroupR": 74, "targetedGroupRSd": 1, "targetedGroup": 73, "targetedGroupF1Sd": 0.5, "expressionCategoryP": 54.4, "expressionCategoryPSd": 1.6, "expressionCategoryR": 61.3, "expressionCategoryRSd": 1.2, "expressionCategory": 56.8, "expressionCategoryF1Sd": 0.4}},
    ];
    return checked(rows, 6);
  },
};
export default board;
