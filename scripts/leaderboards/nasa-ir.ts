// NASA-IR. INDUS Tables 6 and 10 and the INDUS-SDE-ST NASA SMD IR chart.
// The score is NASA-IR recall at ten documents, as a fraction. The original paper evaluates 398 test questions. The INDUS-SDE-ST model card reports six measures at four retrieval cutoffs.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.emnlp-industry.9.pdf';
const digest = '96e54bc612e37078d281b4648c6138f2b34977be9039d2c25c80ccdd8130fd0f';
const board: Leaderboard = {
  benchmark: 'nasa-ir',
  static: 'paper',
  url: 'https://aclanthology.org/2024.emnlp-industry.9/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is NASA-IR recall at ten documents, as a fraction. The original paper evaluates 398 test questions. The INDUS-SDE-ST model card reports six measures at four retrieval cutoffs.",
  stats: {
    "accuracy1": {"name": "Accuracy@1", "unit": "score", "better": "higher"},
    "precision1": {"name": "Precision@1", "unit": "score", "better": "higher"},
    "recall1": {"name": "Recall@1", "unit": "score", "better": "higher"},
    "ndcg1": {"name": "nDCG@1", "unit": "score", "better": "higher"},
    "mrr1": {"name": "MRR@1", "unit": "score", "better": "higher"},
    "map1": {"name": "MAP@1", "unit": "score", "better": "higher"},
    "accuracy3": {"name": "Accuracy@3", "unit": "score", "better": "higher"},
    "precision3": {"name": "Precision@3", "unit": "score", "better": "higher"},
    "recall3": {"name": "Recall@3", "unit": "score", "better": "higher"},
    "ndcg3": {"name": "nDCG@3", "unit": "score", "better": "higher"},
    "mrr3": {"name": "MRR@3", "unit": "score", "better": "higher"},
    "map3": {"name": "MAP@3", "unit": "score", "better": "higher"},
    "accuracy5": {"name": "Accuracy@5", "unit": "score", "better": "higher"},
    "precision5": {"name": "Precision@5", "unit": "score", "better": "higher"},
    "recall5": {"name": "Recall@5", "unit": "score", "better": "higher"},
    "ndcg5": {"name": "nDCG@5", "unit": "score", "better": "higher"},
    "mrr5": {"name": "MRR@5", "unit": "score", "better": "higher"},
    "map5": {"name": "MAP@5", "unit": "score", "better": "higher"},
    "accuracy10": {"name": "Accuracy@10", "unit": "score", "better": "higher"},
    "precision10": {"name": "Precision@10", "unit": "score", "better": "higher"},
    "ndcg10": {"name": "nDCG@10", "unit": "score", "better": "higher"},
    "mrr10": {"name": "MRR@10", "unit": "score", "better": "higher"},
    "map10": {"name": "MAP@10", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png'))).digest('hex') !== 'ed1efc98b0f9749b262952849753a62a9af4971cb9b735446eefb7428b034c32') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "RoBERTa-base (INDUS retrieval fine-tune)", "score": 0.66, "setting": "INDUS study", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=6"},
      {"model": "BGE Base", "score": 0.67, "setting": "INDUS study", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=6"},
      {"model": "INDUS-Retriever Base", "score": 0.71, "setting": "INDUS study", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=6"},
      {"model": "MiniLM-v2", "score": 0.62, "setting": "INDUS study", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=6"},
      {"model": "BGE Small", "score": 0.66, "setting": "INDUS study", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=6"},
      {"model": "INDUS-Retriever Small", "score": 0.73, "setting": "INDUS study, one-stage training", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=6"},
      {"model": "INDUS-Retriever Small", "score": 0.72, "setting": "INDUS study, stagewise training", "link": "https://aclanthology.org/2024.emnlp-industry.9.pdf#page=12"},
      {"model": "modernbert-embed-base", "score": 0.68, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.5, "accuracy3": 0.61, "accuracy5": 0.64, "accuracy10": 0.68, "precision1": 0.5, "precision3": 0.2, "precision5": 0.13, "precision10": 0.07, "recall1": 0.5, "recall3": 0.61, "recall5": 0.64, "ndcg1": 0.5, "ndcg3": 0.57, "ndcg5": 0.58, "ndcg10": 0.59, "mrr1": 0.5, "mrr3": 0.55, "mrr5": 0.56, "mrr10": 0.56, "map1": 0.5, "map3": 0.55, "map5": 0.56, "map10": 0.56}},
      {"model": "nasa-smd-ibm-st-v2", "score": 0.71, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.53, "accuracy3": 0.63, "accuracy5": 0.67, "accuracy10": 0.71, "precision1": 0.53, "precision3": 0.21, "precision5": 0.13, "precision10": 0.07, "recall1": 0.53, "recall3": 0.63, "recall5": 0.67, "ndcg1": 0.53, "ndcg3": 0.59, "ndcg5": 0.61, "ndcg10": 0.62, "mrr1": 0.53, "mrr3": 0.57, "mrr5": 0.58, "mrr10": 0.59, "map1": 0.53, "map3": 0.57, "map5": 0.58, "map10": 0.59}},
      {"model": "indus-sde-st-v0.1", "score": 0.66, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.47, "accuracy3": 0.58, "accuracy5": 0.62, "accuracy10": 0.66, "precision1": 0.47, "precision3": 0.19, "precision5": 0.12, "precision10": 0.07, "recall1": 0.47, "recall3": 0.58, "recall5": 0.62, "ndcg1": 0.47, "ndcg3": 0.54, "ndcg5": 0.55, "ndcg10": 0.57, "mrr1": 0.47, "mrr3": 0.52, "mrr5": 0.53, "mrr10": 0.54, "map1": 0.47, "map3": 0.52, "map5": 0.53, "map10": 0.54}},
      {"model": "indus-sde-st-v0.2_whole-moon-14", "score": 0.58, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.38, "accuracy3": 0.5, "accuracy5": 0.54, "accuracy10": 0.58, "precision1": 0.38, "precision3": 0.17, "precision5": 0.11, "precision10": 0.06, "recall1": 0.38, "recall3": 0.5, "recall5": 0.54, "ndcg1": 0.38, "ndcg3": 0.45, "ndcg5": 0.47, "ndcg10": 0.48, "mrr1": 0.38, "mrr3": 0.44, "mrr5": 0.45, "mrr10": 0.45, "map1": 0.38, "map3": 0.44, "map5": 0.45, "map10": 0.45}},
      {"model": "indus-sde-st-v0.2_atomic-plasma-15", "score": 0.69, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.48, "accuracy3": 0.6, "accuracy5": 0.65, "accuracy10": 0.69, "precision1": 0.48, "precision3": 0.2, "precision5": 0.13, "precision10": 0.07, "recall1": 0.48, "recall3": 0.6, "recall5": 0.65, "ndcg1": 0.48, "ndcg3": 0.55, "ndcg5": 0.57, "ndcg10": 0.58, "mrr1": 0.48, "mrr3": 0.53, "mrr5": 0.54, "mrr10": 0.55, "map1": 0.48, "map3": 0.53, "map5": 0.54, "map10": 0.55}},
      {"model": "indus-sde-st-v0.2_vocal-river-16", "score": 0.62, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.44, "accuracy3": 0.55, "accuracy5": 0.58, "accuracy10": 0.62, "precision1": 0.44, "precision3": 0.18, "precision5": 0.12, "precision10": 0.06, "recall1": 0.44, "recall3": 0.55, "recall5": 0.58, "ndcg1": 0.44, "ndcg3": 0.5, "ndcg5": 0.51, "ndcg10": 0.53, "mrr1": 0.44, "mrr3": 0.49, "mrr5": 0.49, "mrr10": 0.5, "map1": 0.44, "map3": 0.49, "map5": 0.49, "map10": 0.5}},
      {"model": "text-embedding-3-small", "score": 0.74, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.58, "accuracy3": 0.67, "accuracy5": 0.7, "accuracy10": 0.74, "precision1": 0.58, "precision3": 0.22, "precision5": 0.14, "precision10": 0.07, "recall1": 0.58, "recall3": 0.67, "recall5": 0.7, "ndcg1": 0.58, "ndcg3": 0.63, "ndcg5": 0.64, "ndcg10": 0.66, "mrr1": 0.58, "mrr3": 0.62, "mrr5": 0.62, "mrr10": 0.63, "map1": 0.58, "map3": 0.62, "map5": 0.62, "map10": 0.63}},
      {"model": "text-embedding-3-large", "score": 0.78, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.61, "accuracy3": 0.71, "accuracy5": 0.74, "accuracy10": 0.78, "precision1": 0.61, "precision3": 0.24, "precision5": 0.15, "precision10": 0.08, "recall1": 0.61, "recall3": 0.71, "recall5": 0.74, "ndcg1": 0.61, "ndcg3": 0.67, "ndcg5": 0.68, "ndcg10": 0.69, "mrr1": 0.61, "mrr3": 0.66, "mrr5": 0.66, "mrr10": 0.67, "map1": 0.61, "map3": 0.66, "map5": 0.66, "map10": 0.67}},
      {"model": "indus-sde-st-v0.2_super-armadillo-25", "score": 0.66, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.47, "accuracy3": 0.58, "accuracy5": 0.62, "accuracy10": 0.66, "precision1": 0.47, "precision3": 0.19, "precision5": 0.12, "precision10": 0.07, "recall1": 0.47, "recall3": 0.58, "recall5": 0.62, "ndcg1": 0.47, "ndcg3": 0.54, "ndcg5": 0.55, "ndcg10": 0.57, "mrr1": 0.47, "mrr3": 0.52, "mrr5": 0.53, "mrr10": 0.53, "map1": 0.47, "map3": 0.52, "map5": 0.53, "map10": 0.53}},
      {"model": "indus-sde-st-v0.2_drawn-puddle-31", "score": 0.66, "setting": "INDUS-SDE-ST v0.2 model card", "link": "https://cdn-uploads.huggingface.co/production/uploads/63f0e7de9cf89c9ed1bf92a2/mBS-fUgXAqn0LqBKMg80S.png", "metrics": {"accuracy1": 0.47, "accuracy3": 0.59, "accuracy5": 0.62, "accuracy10": 0.66, "precision1": 0.47, "precision3": 0.2, "precision5": 0.12, "precision10": 0.07, "recall1": 0.47, "recall3": 0.59, "recall5": 0.62, "ndcg1": 0.47, "ndcg3": 0.54, "ndcg5": 0.56, "ndcg10": 0.57, "mrr1": 0.47, "mrr3": 0.53, "mrr5": 0.53, "mrr10": 0.54, "map1": 0.47, "map3": 0.53, "map5": 0.53, "map10": 0.54}},
    ];
    return checked(rows, 17);
  },
};
export default board;
