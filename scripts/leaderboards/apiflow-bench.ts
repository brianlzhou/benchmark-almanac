// APIFlow-Bench: contributed by Postman to the Fireworks Specialized Intelligence Index.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
const source = fireworksBoard("apiflow-bench", "workflow-automation/apiflow-bench");
source.stats = {"cachedTokens": {"name": "Cached input tokens", "unit": "tokens", "better": "lower"}, "cost_per_task": {"name": "Cost per task", "unit": "usd", "better": "lower"}, "duration_per_task": {"name": "Duration per task", "unit": "seconds", "better": "lower"}, "k": {"name": "Attempts (k)", "unit": "count"}, "reasoningTokens": {"name": "Reasoning tokens", "unit": "tokens", "better": "lower"}, "recordedOutput": {"name": "Output tokens", "unit": "tokens", "better": "lower"}, "uncachedInput": {"name": "Uncached input tokens", "unit": "tokens", "better": "lower"}};
export default source;
