import type { Leaderboard } from "./types.ts";
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from "./kaggle-game-arena.ts";

const OWNER = "kdcyberdude";
const SLUG = "conceptlearning";

const board: Leaderboard = {
  benchmark: "concept-learning-kdcyberdude",
  url: `https://www.kaggle.com/benchmarks/${OWNER}/${SLUG}`,
  feed: kaggleFeed(OWNER, SLUG),
  terms: KAGGLE_TERMS,
  parts: {
    "disjunctiveNoiseConceptLearning": "Disjunctive noise concept learning",
    "digitCipherConceptLearning": "Digit cipher concept learning",
    "dualRecurrenceConceptLearning": "Dual recurrence concept learning",
    "encodedTripleConceptLearning": "Encoded triple concept learning",
    "nestedLogicConceptLearning": "Nested logic concept learning",
    "positionalEncodeConceptLearning": "Positional encode concept learning",
    "layeredTransformConceptLearning": "Layered transform concept learning",
    "consonantClustersConceptLearning": "Consonant clusters concept learning",
    "modularSubsequenceConceptLearning": "Modular subsequence concept learning",
    "semanticOverrideConceptLearning": "Semantic override concept learning",
    "positionalMappingConceptLearning": "Positional mapping concept learning",
    "relationalPairsConceptLearning": "Relational pairs concept learning",
    "stateMachineConceptLearning": "State machine concept learning",
    "tripleParityConceptLearning": "Triple parity concept learning",
    "vowelRotationConceptLearning": "Vowel rotation concept learning",
    "violationCounterConceptLearning": "Violation counter concept learning",
    "interleaveReverseConceptLearning": "Interleave reverse concept learning",
    "gridTransformConceptLearning": "Grid transform concept learning",
  },
  fetch: () =>
    kaggleRows(OWNER, SLUG, "(Overall)", 100, {
      "disjunctiveNoiseConceptLearning": { task: "disjunctive_noise_concept_learning", scale: 100 },
      "digitCipherConceptLearning": { task: "digit_cipher_concept_learning", scale: 100 },
      "dualRecurrenceConceptLearning": { task: "dual_recurrence_concept_learning", scale: 100 },
      "encodedTripleConceptLearning": { task: "encoded_triple_concept_learning", scale: 100 },
      "nestedLogicConceptLearning": { task: "nested_logic_concept_learning", scale: 100 },
      "positionalEncodeConceptLearning": { task: "positional_encode_concept_learning", scale: 100 },
      "layeredTransformConceptLearning": { task: "layered_transform_concept_learning", scale: 100 },
      "consonantClustersConceptLearning": { task: "consonant_clusters_concept_learning", scale: 100 },
      "modularSubsequenceConceptLearning": { task: "modular_subsequence_concept_learning", scale: 100 },
      "semanticOverrideConceptLearning": { task: "semantic_override_concept_learning", scale: 100 },
      "positionalMappingConceptLearning": { task: "positional_mapping_concept_learning", scale: 100 },
      "relationalPairsConceptLearning": { task: "relational_pairs_concept_learning", scale: 100 },
      "stateMachineConceptLearning": { task: "state_machine_concept_learning", scale: 100 },
      "tripleParityConceptLearning": { task: "triple_parity_concept_learning", scale: 100 },
      "vowelRotationConceptLearning": { task: "vowel_rotation_concept_learning", scale: 100 },
      "violationCounterConceptLearning": { task: "violation_counter_concept_learning", scale: 100 },
      "interleaveReverseConceptLearning": { task: "interleave_reverse_concept_learning", scale: 100 },
      "gridTransformConceptLearning": { task: "grid_transform_concept_learning", scale: 100 },
    }),
};
export default board;
