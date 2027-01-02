// Facts a benchmark's own paper states (data/paper-facts.json) and how often other works cite that paper
// (data/citations.json, read from OpenAlex). Both files are optional per record: most in-house tests have no paper.
import factsJson from '../../data/paper-facts.json';
import citationsJson from '../../data/citations.json';
import type { PaperCitations, PaperFacts } from './types.ts';

const FACTS = (factsJson as unknown as { benchmarks: Record<string, PaperFacts> }).benchmarks;
const CITES = citationsJson as unknown as { retrieved: string; benchmarks: Record<string, PaperCitations> };

export const paperFactsOf = (id: string): PaperFacts | undefined => FACTS[id];
/** How often other works cite the benchmark's paper. A paper nobody has cited yet gives nothing: a new paper's zero says little. */
export const citationsOf = (id: string): PaperCitations | undefined => (CITES.benchmarks[id]?.cited ? CITES.benchmarks[id] : undefined);
/** The day the citation counts were read (YYYY-MM-DD). */
export const CITATIONS_READ = CITES.retrieved;
