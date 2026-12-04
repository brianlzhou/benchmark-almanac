// APEX-1: General Practitioner: contributed by Mercor to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("apex-1-general-practitioner", "healthcare/apex-1-general-practitioner");
source.stats = {"attemptsExpected": {"name": "Attempts expected", "unit": "count"}, "attemptsScored": {"name": "Attempts scored", "unit": "count"}, "avgTokens": {"name": "Average tokens per attempt", "unit": "tokens", "better": "lower"}, "costPerAttempt": {"name": "Cost per attempt", "unit": "usd", "better": "lower"}, "cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "pass1": {"name": "Pass@1", "unit": "%", "better": "higher"}, "pass1CiHalfWidth": {"name": "Pass@1 95% CI half-width", "unit": "%", "better": "lower"}};
export default source;
