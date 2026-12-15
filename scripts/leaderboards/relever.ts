import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2 averages retrieval scores across the 1,029 queries with at least one positive paragraph. The authors report normalized discounted cumulative gain at rank 10 on a 0–1 scale.
const digest = 'f44d4e7602c58b749f864cb53c866b31f764255724c724878e75222a63385ec0';
const rows: LeaderboardRow[] = [
  {"model": "ColBERTv2", "score": 0.375, "metrics": {"p10": 0.345, "pR": 0.245, "mrr": 0.547, "recall500": 0.687}, "setting": "Late interaction", "params": 0.11},
  {"model": "jina-v4 (late)", "score": 0.346, "metrics": {"p10": 0.322, "pR": 0.242, "mrr": 0.519, "recall500": 0.716}, "setting": "Late interaction", "params": 3.9},
  {"model": "ICT-Querit-v1", "score": 0.316, "metrics": {"p10": 0.294, "pR": 0.197, "mrr": 0.479, "recall500": 0.577}, "setting": "Dense retrieval", "params": 4.0},
  {"model": "Qwen3-Emb-8B", "score": 0.304, "metrics": {"p10": 0.286, "pR": 0.203, "mrr": 0.458, "recall500": 0.582}, "setting": "Dense retrieval", "params": 8.0},
  {"model": "Qwen3-Emb-4B", "score": 0.298, "metrics": {"p10": 0.28, "pR": 0.192, "mrr": 0.448, "recall500": 0.534}, "setting": "Dense retrieval", "params": 4.0},
  {"model": "jina-v5-omni-small", "score": 0.288, "metrics": {"p10": 0.267, "pR": 0.183, "mrr": 0.447, "recall500": 0.539}, "setting": "Dense retrieval", "params": 1.6},
  {"model": "MoD-Embedding", "score": 0.28, "metrics": {"p10": 0.26, "pR": 0.184, "mrr": 0.439, "recall500": 0.539}, "setting": "Dense retrieval", "params": 4.0},
  {"model": "Octen-4B", "score": 0.271, "metrics": {"p10": 0.252, "pR": 0.181, "mrr": 0.432, "recall500": 0.55}, "setting": "Dense retrieval", "params": 4.0},
  {"model": "jasper-en-vl-v1", "score": 0.271, "metrics": {"p10": 0.248, "pR": 0.186, "mrr": 0.442, "recall500": 0.577}, "setting": "Dense retrieval", "params": 1.6},
  {"model": "Jasper-TC-600M", "score": 0.253, "metrics": {"p10": 0.233, "pR": 0.162, "mrr": 0.416, "recall500": 0.5}, "setting": "Dense retrieval", "params": 0.6},
  {"model": "Octen-8B", "score": 0.251, "metrics": {"p10": 0.234, "pR": 0.173, "mrr": 0.412, "recall500": 0.549}, "setting": "Dense retrieval", "params": 8.0},
  {"model": "Octen-0.6B", "score": 0.247, "metrics": {"p10": 0.225, "pR": 0.159, "mrr": 0.41, "recall500": 0.481}, "setting": "Dense retrieval", "params": 0.6},
  {"model": "F2LLM-v2-8B", "score": 0.227, "metrics": {"p10": 0.204, "pR": 0.141, "mrr": 0.397, "recall500": 0.444}, "setting": "Dense retrieval", "params": 8.0},
  {"model": "F2LLM-v2-4B", "score": 0.218, "metrics": {"p10": 0.196, "pR": 0.136, "mrr": 0.383, "recall500": 0.429}, "setting": "Dense retrieval", "params": 4.0},
  {"model": "F2LLM-v2-14B", "score": 0.217, "metrics": {"p10": 0.196, "pR": 0.143, "mrr": 0.384, "recall500": 0.454}, "setting": "Dense retrieval", "params": 14.0},
  {"model": "QZhou-Embedding", "score": 0.205, "metrics": {"p10": 0.192, "pR": 0.122, "mrr": 0.354, "recall500": 0.369}, "setting": "Dense retrieval", "params": 7.0},
  {"model": "LGAI-Emb-Preview", "score": 0.187, "metrics": {"p10": 0.177, "pR": 0.146, "mrr": 0.324, "recall500": 0.492}, "setting": "Dense retrieval", "params": 7.0},
  {"model": "jina-v5-text-small", "score": 0.109, "metrics": {"p10": 0.103, "pR": 0.073, "mrr": 0.207, "recall500": 0.265}, "setting": "Dense retrieval", "params": 0.6},
];

const board: Leaderboard = {
  "benchmark": "relever",
  "url": "https://arxiv.org/pdf/2612.19826",
  "feed": "https://arxiv.org/pdf/2612.19826",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 2 averages retrieval scores across the 1,029 queries with at least one positive paragraph. The authors report normalized discounted cumulative gain at rank 10 on a 0–1 scale.",
  "stats": {
    "p10": {
      "name": "Precision at 10",
      "unit": "score",
      "better": "higher"
    },
    "pR": {
      "name": "Precision at R",
      "unit": "score",
      "better": "higher",
      "note": "R is the number of paragraphs that provide evidence for the query."
    },
    "mrr": {
      "name": "Mean reciprocal rank",
      "unit": "score",
      "better": "higher"
    },
    "recall500": {
      "name": "Recall at 500",
      "unit": "score",
      "better": "higher"
    }
  },
  "aliases": {
    "Qwen3-Emb-8B": "qwen3-embedding-8b",
    "Qwen3-Emb-4B": "qwen3-embedding-4b",
    "jina-v5-omni-small": "jina-embeddings-v5-omni-small"
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
