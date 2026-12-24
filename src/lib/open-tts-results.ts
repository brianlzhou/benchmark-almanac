import type { Score } from './types.ts';
import type { PartOnly } from './score-eligibility.ts';
import { openTtsLanguages } from './open-tts-coverage.ts';

// The measure picker ranks every number it receives. Include both settings for
// language results, but only one best complete run per entry for the headline.
// The coverage table displays the original observations separately.
export function openTtsMeasureRuns(benchmark: string, observations: (Score | PartOnly)[], best: ReadonlySet<Score>) {
  const languages = new Set(openTtsLanguages(benchmark)!.map(l => l.key));
  return observations.map((run): Score | PartOnly => {
    const { value, ...rest } = run;
    const metrics = Object.fromEntries(Object.entries(run.metrics ?? {}).filter(([key]) =>
      key !== 'languagesScored' && (value !== undefined || languages.has(key))));
    if (run.value !== undefined && best.has(run)) return { ...run, metrics };
    return { ...rest, metrics };
  });
}
