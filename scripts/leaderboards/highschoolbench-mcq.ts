import type { Leaderboard } from './types.ts';
import { highSchoolRows } from '../lib/boards/highschoolbench.ts';

const board: Leaderboard = {
  "benchmark": "highschoolbench-mcq",
  "url": "https://huggingface.co/spaces/SciKnowOrg/HighSchoolBench-MCQ-Leaderboard",
  "feed": "https://huggingface.co/spaces/SciKnowOrg/HighSchoolBench-MCQ-Leaderboard/raw/main/data/leaderboard.json",
  "terms": "SciKnowOrg publishes the leaderboard JSON in its public MIT-licensed Hugging Face Space.",
  "headline": "The board reports exact-match accuracy across all 5,519 test questions. It averages results by subject for each option format. The reader excludes the smaller text-only track.",
  "parts": {
    "text": {
      "name": "Text",
      "group": "Option format"
    },
    "table": {
      "name": "Table",
      "group": "Option format"
    },
    "image": {
      "name": "Image",
      "group": "Option format"
    }
  },
  "aliases": {
    "Ministral-3 3B (R)": "ministral-3-3b-reasoning",
    "Ministral-3 14B (R)": "ministral-3-14b",
    "Qwen3-Omni-30B": "qwen3-omni-30b-a3b",
    "Qwen3.5-122B": "qwen3-5-122b-a10b",
    "Qwen3.5-397B": "qwen3-5-397b-a17b",
    "Mistral-3.5-128B": "mistral-medium-3-5",
    "Gemma-4 31B": "gemma-4-31b-it"
  },
  fetch: () => highSchoolRows(board.feed, 'mcq'),
};

export default board;
