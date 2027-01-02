// Facts each model's maker states about it (data/model-facts.json): size, context window, license and the like,
// each with the passage and the page it was read from.
import factsJson from '../../data/model-facts.json';
import type { ModelFacts } from './types.ts';

const FACTS = (factsJson as unknown as { models: Record<string, ModelFacts> }).models;
export const modelFactsOf = (id: string): ModelFacts | undefined => FACTS[id];
