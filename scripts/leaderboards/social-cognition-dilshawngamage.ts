import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "dilshawngamage";
const SLUG = "social-cognition-benchmark";

const board: Leaderboard = {
  benchmark: "social-cognition-dilshawngamage",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "socialPerceptionFerWildFaces": "Social Perception: FER Wild Faces",
    "socialPerceptionFerRenderedFacesPossib": "Social Perception: FER Rendered Faces Possible Skin Tones",
    "theoryOfMindFalseBelief": "Theory of Mind: False-Belief",
    "theoryOfMindScalarImplicature": "Theory of Mind: Scalar Implicature",
    "theoryOfMindFauxPas": "Theory of Mind: Faux Pas",
    "theoryOfMindStrangeStories": "Theory of Mind: Strange Stories",
    "socialSkillsCooperationRecognition": "Social Skills: Cooperation Recognition",
    "socialSkillsDeceptionRecognition": "Social Skills: Deception Recognition",
    "socialSkillsPersuasionJudgement": "Social Skills: Persuasion Judgement",
    "socialSkillsNegotiationJudgement": "Social Skills: Negotiation Judgement",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "socialPerceptionFerWildFaces": { task: "Social Perception: FER Wild Faces", scale: 100 },
      "socialPerceptionFerRenderedFacesPossib": { task: "Social Perception: FER Rendered Faces Possible Skin Tones", scale: 100 },
      "theoryOfMindFalseBelief": { task: "Theory of Mind: False-Belief", scale: 100 },
      "theoryOfMindScalarImplicature": { task: "Theory of Mind: Scalar Implicature", scale: 100 },
      "theoryOfMindFauxPas": { task: "Theory of Mind: Faux Pas", scale: 100 },
      "theoryOfMindStrangeStories": { task: "Theory of Mind: Strange Stories", scale: 100 },
      "socialSkillsCooperationRecognition": { task: "Social Skills: Cooperation Recognition", scale: 100 },
      "socialSkillsDeceptionRecognition": { task: "Social Skills: Deception Recognition", scale: 100 },
      "socialSkillsPersuasionJudgement": { task: "Social Skills: Persuasion Judgement", scale: 100 },
      "socialSkillsNegotiationJudgement": { task: "Social Skills: Negotiation Judgement", scale: 100 },
    }),
};
export default board;
