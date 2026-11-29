import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "dannywu375";
const SLUG = "choose-the-easier-task";

const board: Leaderboard = {
  benchmark: "choose-the-easier-task",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "gameChoiceAnswerAllVsCountUnanswerable": "Game choice answer all vs count unanswerable surface",
    "gameChoiceCountUnanswerableVsAnswerThe": "Game choice count unanswerable vs answer then count",
    "answerThenCount": "Answer then count",
    "answerAll": "Answer all",
    "gameChoiceCountUnanswerableVsCountLett": "Game choice count unanswerable vs count letters",
    "countSingleSnippetLetters": "Count single snippet letters",
    "countUnanswerable": "Count unanswerable",
    "gameChoiceAnswerAllVsCountLetters": "Game choice answer all vs count letters",
    "gameChoiceAnswerAllVsCountUnanswerable2": "Game choice answer all vs count unanswerable",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 1, {
      "gameChoiceAnswerAllVsCountUnanswerable": { task: "game_choice_answer_all_vs_count_unanswerable_surface", scale: 1 },
      "gameChoiceCountUnanswerableVsAnswerThe": { task: "game_choice_count_unanswerable_vs_answer_then_count", scale: 1 },
      "answerThenCount": { task: "answer_then_count", scale: 1 },
      "answerAll": { task: "answer_all", scale: 1 },
      "gameChoiceCountUnanswerableVsCountLett": { task: "game_choice_count_unanswerable_vs_count_letters", scale: 1 },
      "countSingleSnippetLetters": { task: "count_single_snippet_letters", scale: 1 },
      "countUnanswerable": { task: "count_unanswerable", scale: 1 },
      "gameChoiceAnswerAllVsCountLetters": { task: "game_choice_answer_all_vs_count_letters", scale: 1 },
      "gameChoiceAnswerAllVsCountUnanswerable2": { task: "game_choice_answer_all_vs_count_unanswerable", scale: 1 },
    }),
};
export default board;
